'use client'
import { useEffect, useRef } from 'react'

// Loads Three.js from CDN once (same pattern the app uses for the Razorpay
// script), so there's no npm dependency or build step to add.
function loadThree() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') return reject(new Error('no window'))
    if (window.THREE) return resolve(window.THREE)
    const existing = document.getElementById('three-cdn')
    if (existing) {
      existing.addEventListener('load', () => resolve(window.THREE))
      existing.addEventListener('error', reject)
      return
    }
    const s = document.createElement('script')
    s.id = 'three-cdn'
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
    s.onload = () => resolve(window.THREE)
    s.onerror = reject
    document.head.appendChild(s)
  })
}

const easeOutBack = (x) => {
  const c1 = 1.70158, c3 = c1 + 1
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export default function GiftBox3D() {
  const mountRef = useRef(null)

  useEffect(() => {
    let renderer, frameId, cleanup
    let disposed = false
    const mount = mountRef.current
    let openP = 0          // eased open amount (0 closed → 1 fully open)
    let scrollTarget = 0   // where scroll says it should be

    loadThree()
      .then((THREE) => {
        if (disposed || !mount || !THREE) return

        const width = mount.clientWidth || 440
        const height = mount.clientHeight || 440

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100)
        camera.position.set(0, 0.8, 7)
        camera.lookAt(0, 0.4, 0)

        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        renderer.setSize(width, height)
        mount.appendChild(renderer.domElement)

        scene.add(new THREE.AmbientLight(0xffffff, 0.8))
        const key = new THREE.DirectionalLight(0xffffff, 0.95)
        key.position.set(4, 7, 5)
        scene.add(key)
        const fill = new THREE.DirectionalLight(0xffd9a0, 0.35)
        fill.position.set(-5, 2, 4)
        scene.add(fill)

        const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xe8b04b, roughness: 0.28, metalness: 0.4 })

        // ---- Main gift box (base stays put, lid group lifts open) ----
        const box = new THREE.Group()

        const baseMat = new THREE.MeshStandardMaterial({ color: 0xb5533c, roughness: 0.45, metalness: 0.1 })
        const base = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 2), baseMat)
        base.position.y = -0.15
        box.add(base)
        // ribbon cross around the base
        const rbV = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.55, 2.04), ribbonMat)
        rbV.position.y = -0.15; box.add(rbV)
        const rbH = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.55, 0.34), ribbonMat)
        rbH.position.y = -0.15; box.add(rbH)

        // lid + bow (this whole group opens)
        const lidGroup = new THREE.Group()
        const lidMat = new THREE.MeshStandardMaterial({ color: 0xc0603f, roughness: 0.4, metalness: 0.12 })
        const lid = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 2.2), lidMat)
        lidGroup.add(lid)
        const loopGeo = new THREE.TorusGeometry(0.42, 0.12, 12, 32)
        const loopL = new THREE.Mesh(loopGeo, ribbonMat)
        loopL.position.set(-0.4, 0.43, 0); loopL.rotation.z = Math.PI / 2; loopL.scale.set(1, 0.6, 1)
        lidGroup.add(loopL)
        const loopR = new THREE.Mesh(loopGeo, ribbonMat)
        loopR.position.set(0.4, 0.43, 0); loopR.rotation.z = Math.PI / 2; loopR.scale.set(1, 0.6, 1)
        lidGroup.add(loopR)
        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), ribbonMat)
        knot.position.y = 0.43; lidGroup.add(knot)
        lidGroup.position.y = 0.85
        box.add(lidGroup)

        box.rotation.x = -0.12
        scene.add(box)

        // ---- Mini gift boxes that spring out ----
        const miniColors = [0xb5533c, 0x4a6b3c, 0x7fa8c9, 0xe8b04b, 0xc0603f, 0x9c6ab0, 0xd98a5b]
        const emitCenter = new THREE.Vector3(0, 0.4, 0)
        const minis = []
        const N = 9
        for (let i = 0; i < N; i++) {
          const g = new THREE.Group()
          const m = new THREE.MeshStandardMaterial({ color: miniColors[i % miniColors.length], roughness: 0.45, metalness: 0.12 })
          const cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m)
          g.add(cube)
          // tiny ribbon cross
          const tv = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.02, 1.02), ribbonMat)
          const th = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 0.18), ribbonMat)
          g.add(tv); g.add(th)
          const ang = (i / N) * Math.PI * 2 + 0.4
          g.userData = {
            dir: new THREE.Vector3(Math.cos(ang), 1.1 + Math.random() * 0.7, Math.sin(ang)).normalize(),
            dist: 2.2 + Math.random() * 1.9,
            phase: (i / N) * 0.35,
            spin: 0.02 + Math.random() * 0.035,
            baseScale: 0.34 + Math.random() * 0.12,
          }
          g.visible = false
          box.add(g)
          minis.push(g)
        }

        // ---- Scroll drives how far open we are ----
        let maxScroll = window.innerHeight * 0.7
        const onScroll = () => { scrollTarget = clamp(window.scrollY / maxScroll, 0, 1) }
        window.addEventListener('scroll', onScroll, { passive: true })
        onScroll()

        // subtle mouse tilt (pitch only — the box already auto-spins on Y)
        let tiltX = 0
        const onMove = (e) => {
          tiltX = (e.clientY / window.innerHeight - 0.5) * 0.25
        }
        window.addEventListener('mousemove', onMove, { passive: true })

        let t = 0
        const animate = () => {
          frameId = requestAnimationFrame(animate)
          t += 0.005
          openP += (scrollTarget - openP) * 0.08

          // gentle idle spin + mouse pitch
          box.rotation.y += 0.0035
          box.rotation.x += (-0.12 + tiltX - box.rotation.x) * 0.04
          box.position.y = Math.sin(t * 3) * 0.06

          // lid lifts & tilts back as it opens
          const lp = easeOutCubic(clamp(openP * 1.1, 0, 1))
          lidGroup.position.y = 0.85 + lp * 1.7
          lidGroup.position.z = -lp * 0.35
          lidGroup.rotation.x = -lp * 0.55

          // minis spring out with a bouncy overshoot
          for (const g of minis) {
            const d = g.userData
            const local = clamp((openP - d.phase) / (1 - d.phase || 1), 0, 1)
            g.visible = local > 0.001
            const e = easeOutBack(local)
            g.position.set(
              emitCenter.x + d.dir.x * d.dist * e,
              emitCenter.y + d.dir.y * d.dist * e,
              emitCenter.z + d.dir.z * d.dist * e
            )
            // gentle hover once they're out
            const drift = local * 0.14
            g.position.x += Math.sin(t * 1.6 + d.phase * 12) * drift
            g.position.y += Math.cos(t * 1.4 + d.phase * 12) * drift
            const s = clamp(local * 2.5, 0, 1) * d.baseScale
            g.scale.setScalar(s)
            g.rotation.x += d.spin
            g.rotation.y += d.spin * 1.3
          }

          renderer.render(scene, camera)
        }
        animate()

        const onResize = () => {
          const w = mount.clientWidth, h = mount.clientHeight
          if (!w || !h) return
          maxScroll = window.innerHeight * 0.7
          camera.aspect = w / h
          camera.updateProjectionMatrix()
          renderer.setSize(w, h)
        }
        window.addEventListener('resize', onResize)

        cleanup = () => {
          window.removeEventListener('scroll', onScroll)
          window.removeEventListener('mousemove', onMove)
          window.removeEventListener('resize', onResize)
        }
      })
      .catch(() => {}) // if the CDN fails, the hero simply renders without the 3D box

    return () => {
      disposed = true
      if (frameId) cancelAnimationFrame(frameId)
      if (cleanup) cleanup()
      if (renderer) {
        renderer.dispose()
        const el = renderer.domElement
        if (el && el.parentNode) el.parentNode.removeChild(el)
      }
    }
  }, [])

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', zIndex: 1 }}
    />
  )
}
