import { Canvas, useFrame } from '@react-three/fiber'
import { Html, MeshDistortMaterial, Sparkles, Stars, Trail } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { makeGlowTexture, makeNebulaTexture, makePlanetTexture, makeRingTexture } from './textures'

export const RADIUS = 7.5
const TAU = Math.PI * 2
const { damp } = THREE.MathUtils
const mod = (n, m) => ((n % m) + m) % m

/* ------------------------------------------------------------------ */
/*  Bầu trời: nebula + sao                                             */
/* ------------------------------------------------------------------ */
function Sky({ lowPower }) {
  const tex = useMemo(() => makeNebulaTexture(42, lowPower ? 0.5 : 1), [lowPower])
  const ref = useRef()
  useFrame((_, dt) => {
    ref.current.rotation.y += dt * 0.004
  })
  return (
    <group>
      <mesh ref={ref}>
        <sphereGeometry args={[220, 48, 24]} />
        <meshBasicMaterial map={tex} side={THREE.BackSide} depthWrite={false} toneMapped={false} />
      </mesh>
      <Stars radius={150} depth={60} count={lowPower ? 2500 : 6000} factor={5} saturation={0.5} fade speed={0.6} />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Mặt trời trung tâm = "Hoàng" — xoay theo hướng con trỏ             */
/* ------------------------------------------------------------------ */
function Sun({ onClick, onHover, lowPower }) {
  const group = useRef()
  const mat = useRef()
  const [hover, setHover] = useState(false)
  const glow = useMemo(() => makeGlowTexture('#ffe082'), [])
  const surface = useMemo(
    () =>
      makePlanetTexture({
        type: 'rock',
        colors: ['#ff8f00', '#ffb300', '#ff6d00', '#ffd54f', '#ffe082', '#e65100'],
        seed: 77,
      }, lowPower ? 0.5 : 1),
    [lowPower],
  )

  useFrame((state, dt) => {
    const { pointer, clock } = state
    group.current.rotation.y = damp(group.current.rotation.y, pointer.x * 0.7 + clock.elapsedTime * 0.05, 2.5, dt)
    group.current.rotation.x = damp(group.current.rotation.x, -pointer.y * 0.5, 2.5, dt)
    const s = damp(group.current.scale.x, hover ? 1.08 : 1, 5, dt)
    group.current.scale.setScalar(s)
    if (mat.current) mat.current.distort = damp(mat.current.distort, hover ? 0.5 : 0.3, 4, dt)
  })

  return (
    <group ref={group}>
      <mesh
        onClick={(e) => {
          e.stopPropagation()
          onClick()
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
          onHover('HOME')
        }}
        onPointerOut={() => {
          setHover(false)
          onHover(null)
        }}
      >
        <sphereGeometry args={[1.7, lowPower ? 48 : 96, lowPower ? 48 : 96]} />
        <MeshDistortMaterial
          ref={mat}
          map={surface}
          emissiveMap={surface}
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={1.7}
          roughness={0.35}
          distort={0.3}
          speed={1.8}
          toneMapped={false}
        />
      </mesh>
      <sprite scale={[9, 9, 1]}>
        <spriteMaterial map={glow} blending={THREE.AdditiveBlending} depthWrite={false} transparent toneMapped={false} opacity={0.9} />
      </sprite>
      <pointLight color="#ffd8a0" intensity={2.8} decay={0} distance={0} />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Hào quang khí quyển (fresnel shader)                               */
/* ------------------------------------------------------------------ */
const atmoVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`
const atmoFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uPower;
  uniform float uStrength;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float f = pow(1.0 - max(dot(vNormal, vView), 0.0), uPower);
    gl_FragColor = vec4(uColor * uStrength, f);
  }
`

function Atmosphere({ size, color, active }) {
  const mat = useRef()
  const uniforms = useMemo(
    () => ({ uColor: { value: new THREE.Color(color) }, uPower: { value: 2.6 }, uStrength: { value: 1.2 } }),
    [color],
  )
  useFrame((_, dt) => {
    const u = mat.current.uniforms
    u.uStrength.value = damp(u.uStrength.value, active ? 2.2 : 1.1, 4, dt)
  })
  return (
    <mesh scale={1.16}>
      <sphereGeometry args={[size, 32, 32]} />
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        vertexShader={atmoVertex}
        fragmentShader={atmoFragment}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  )
}

/* ------------------------------------------------------------------ */
/*  Vành đai hành tinh                                                 */
/* ------------------------------------------------------------------ */
function PlanetRings({ ring }) {
  const { geometry, texture } = useMemo(() => {
    const g = new THREE.RingGeometry(ring.inner, ring.outer, 160, 1)
    // UV theo bán kính để texture chạy thành từng vòng
    const pos = g.attributes.position
    const uv = g.attributes.uv
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      uv.setXY(i, (v.length() - ring.inner) / (ring.outer - ring.inner), 0.5)
    }
    return { geometry: g, texture: makeRingTexture(ring.colors, ring.seed) }
  }, [ring])

  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2 + 0.32, 0, 0]}>
      <meshStandardMaterial map={texture} transparent side={THREE.DoubleSide} depthWrite={false} roughness={0.9} />
    </mesh>
  )
}

function Moon({ moon }) {
  const pivot = useRef()
  useFrame((_, dt) => {
    pivot.current.rotation.y += dt * moon.speed
  })
  return (
    <group ref={pivot} rotation={[0.35, 0, 0]}>
      <mesh position={[moon.distance, 0, 0]}>
        <sphereGeometry args={[moon.size, 32, 32]} />
        <meshStandardMaterial color={moon.color} roughness={1} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Một hành tinh trên quỹ đạo                                         */
/* ------------------------------------------------------------------ */
function Planet({ data, index, angle, active, hovered, mode, setHovered, onSelect, lowPower }) {
  const bob = useRef()
  const body = useRef()
  const label = useRef()
  const world = useMemo(() => new THREE.Vector3(), [])
  const texture = useMemo(() => makePlanetTexture(data.texture, lowPower ? 0.5 : 1), [data, lowPower])
  const position = [Math.sin(angle) * RADIUS, 0, Math.cos(angle) * RADIUS]

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    body.current.rotation.y += dt * data.spin
    bob.current.position.y = Math.sin(t * 0.8 + index * 1.3) * 0.18

    const target = active ? (mode === 'open' ? 1.05 : 1.2) : hovered ? 1.12 : 0.92
    bob.current.scale.setScalar(damp(bob.current.scale.x, target, 6, dt))

    // nhãn: mờ dần khi hành tinh ở phía sau, ẩn khi đang mở panel
    if (label.current) {
      bob.current.getWorldPosition(world)
      const depth = THREE.MathUtils.clamp((world.z + RADIUS) / (2 * RADIUS), 0, 1)
      const hide = mode === 'open' || (active && mode === 'explore')
      const o = hide ? 0 : 0.12 + depth * 0.88
      label.current.style.opacity = o.toFixed(2)
    }
  })

  return (
    <group position={position}>
      <group
        ref={bob}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(index)
        }}
        onPointerOut={() => setHovered((h) => (h === index ? null : h))}
        onClick={(e) => {
          e.stopPropagation()
          onSelect(index)
        }}
      >
        <group rotation={[0, 0, data.tilt]}>
          <mesh ref={body}>
            <sphereGeometry args={[data.size, lowPower ? 32 : 64, lowPower ? 32 : 64]} />
            <meshStandardMaterial
              map={texture}
              roughness={0.82}
              metalness={0.05}
              emissive={data.glow}
              emissiveIntensity={active ? 0.12 : 0.04}
            />
          </mesh>
          {data.ring && <PlanetRings ring={data.ring} />}
        </group>
        <Atmosphere size={data.size} color={data.glow} active={active || hovered} />
        {data.moon && <Moon moon={data.moon} />}
        <Html center position={[0, data.size + 0.75, 0]} distanceFactor={11} zIndexRange={[5, 0]}>
          <div ref={label} className={`planet-label${active ? ' is-active' : ''}${hovered ? ' is-hover' : ''}`}>
            <span>{data.no}</span>
            {data.title}
          </div>
        </Html>
      </group>
    </group>
  )
}

function OrbitRing() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[RADIUS - 0.012, RADIUS + 0.012, 256]} />
        <meshBasicMaterial color="#9fb4ff" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[RADIUS - 1.6, RADIUS + 1.6, 256]} />
        <meshBasicMaterial color="#6f7dff" transparent opacity={0.025} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  )
}

function PlanetSystem({ planets, focus, mode, hovered, setHovered, onSelect, lowPower }) {
  const group = useRef()
  const n = planets.length
  const index = mod(focus, n)

  useFrame((_, dt) => {
    const target = (-focus * TAU) / n
    group.current.rotation.y = damp(group.current.rotation.y, target, mode === 'open' ? 2.6 : 3.2, dt)
  })

  return (
    <group ref={group}>
      <OrbitRing />
      {planets.map((p, i) => (
        <Planet
          key={p.id}
          data={p}
          index={i}
          angle={(i * TAU) / n}
          active={i === index && mode !== 'home'}
          hovered={hovered === i}
          mode={mode}
          setHovered={setHovered}
          onSelect={onSelect}
          lowPower={lowPower}
        />
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Sao chổi bám theo con trỏ + ánh sáng chiếu lên hành tinh           */
/* ------------------------------------------------------------------ */
function CursorComet() {
  const light = useRef()
  const orb = useRef()
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), d: new THREE.Vector3() }), [])

  useFrame((state, dt) => {
    const { pointer, camera } = state
    tmp.v.set(pointer.x, pointer.y, 0.5).unproject(camera)
    tmp.d.copy(tmp.v).sub(camera.position).normalize()
    tmp.v.copy(camera.position).addScaledVector(tmp.d, 8)
    const k = 1 - Math.exp(-dt * 7)
    orb.current.position.lerp(tmp.v, k)
    light.current.position.copy(orb.current.position)
  })

  return (
    <>
      <Trail width={0.9} length={7} color="#7ee8ff" attenuation={(w) => w * w} decay={1.2}>
        <mesh ref={orb}>
          <sphereGeometry args={[0.045, 16, 16]} />
          <meshBasicMaterial color={[2.2, 4, 5]} toneMapped={false} />
        </mesh>
      </Trail>
      <pointLight ref={light} color="#7ee8ff" intensity={14} distance={7} decay={1.6} />
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Camera bay giữa các trạng thái + parallax theo chuột               */
/* ------------------------------------------------------------------ */
function CameraRig({ mode }) {
  const look = useRef(new THREE.Vector3(0, 0, 0))
  const t = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3() }), [])

  useFrame((state, dt) => {
    const { camera, pointer, size } = state
    const narrow = size.width / size.height < 0.9

    if (mode === 'home') {
      if (narrow) {
        t.pos.set(0, 10, 27)
        t.look.set(0, 3.2, 0)
      } else {
        t.pos.set(0, 7.5, 18.5)
        t.look.set(-4.6, 0.2, 0)
      }
    } else if (mode === 'explore') {
      if (narrow) {
        t.pos.set(0, 8, 24)
        t.look.set(0, -0.8, 0)
      } else {
        t.pos.set(0, 5.5, 16.5)
        t.look.set(0, 0.4, 0)
      }
    } else if (narrow) {
      // panel nằm dưới -> hành tinh ở nửa trên màn hình
      t.pos.set(0, -0.6, RADIUS + 6.8)
      t.look.set(0, -1.9, RADIUS)
    } else {
      // panel bên phải -> hành tinh lệch trái
      t.pos.set(1.9, 0.7, RADIUS + 5.3)
      t.look.set(1.9, 0.1, RADIUS)
    }

    const par = mode === 'open' ? 0.3 : 1
    t.pos.x += pointer.x * par
    t.pos.y += pointer.y * par * 0.6

    const k = 1 - Math.exp(-dt * 2.2)
    camera.position.lerp(t.pos, k)
    look.current.lerp(t.look, k)
    camera.lookAt(look.current)
  })
  return null
}

/* ------------------------------------------------------------------ */
export default function Scene({ planets, focus, mode, hovered, setHovered, onSelect, onSun, onMiss, onReady, onLost, lowPower, setCursorLabel }) {
  // GPU làm mất WebGL context (máy yếu / trình duyệt chặn) -> sau 2s chưa khôi phục thì tắt 3D
  const handleCreated = (state) => {
    const el = state.gl.domElement
    let timer = 0
    el.addEventListener('webglcontextlost', () => {
      clearTimeout(timer)
      timer = setTimeout(onLost, 2000)
    })
    el.addEventListener('webglcontextrestored', () => clearTimeout(timer))
    onReady()
  }

  useEffect(() => {
    if (hovered !== null) setCursorLabel(mode === 'open' && mod(focus, planets.length) === hovered ? null : 'OPEN')
    else setCursorLabel(null)
  }, [hovered, mode, focus, planets.length, setCursorLabel])

  return (
    <Canvas
      className="scene-canvas"
      camera={{ position: [0, 9, 34], fov: 45, near: 0.1, far: 600 }}
      dpr={[1, lowPower ? 1.25 : 1.75]}
      gl={{ antialias: lowPower, powerPreference: lowPower ? 'default' : 'high-performance' }}
      onCreated={handleCreated}
      onPointerMissed={onMiss}
    >
      <color attach="background" args={['#04050c']} />
      <ambientLight intensity={0.16} />
      <Sky lowPower={lowPower} />
      <Sparkles count={lowPower ? 40 : 120} scale={[26, 8, 26]} size={2.2} speed={0.25} color="#ffe0a3" opacity={0.6} />
      <Sun onClick={onSun} onHover={setCursorLabel} lowPower={lowPower} />
      <PlanetSystem planets={planets} focus={focus} mode={mode} hovered={hovered} setHovered={setHovered} onSelect={onSelect} lowPower={lowPower} />
      {!lowPower && <CursorComet />}
      <CameraRig mode={mode} />
      {!lowPower && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={0.95} luminanceThreshold={0.9} luminanceSmoothing={0.2} />
          <Vignette eskil={false} offset={0.18} darkness={0.85} />
        </EffectComposer>
      )}
    </Canvas>
  )
}
