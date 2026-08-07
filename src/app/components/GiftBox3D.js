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

export default function GiftBox3D() {
  const mountRef = useRef(null)

  useEffect(() => {
    let renderer, frameId, cleanup
    let disposed = false
    const mount = mountRef.current
    const target = { rx: -0.15, ry: 0.6 }

    loadThree()
      .then((THREE) => {
        if (disposed || !mount || !THREE) return

        const width = mount.clientWidth || 420
        const height = mount.clientHeight || 420

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100)
        camera.position.set(0, 0.5, 6.5)

        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        renderer.setSize(width, height)
        mount.appendChild(renderer.domElement)

        // Lighting
        scene.add(new THREE.AmbientLight(0xffffff, 0.75))
        const key = new THREE.DirectionalLight(0xffffff, 0.95)
        key.position.set(4, 6, 5)
        scene.add(key)
        const fill = new THREE.DirectionalLight(0xffd9a0, 0.35)
        fill.position.set(-5, 2, 4)
        scene.add(fill)

        // Materials (GiftSoul palette)
        const baseMat = new THREE.MeshStandardMaterial({ color: 0xb5533c, roughness: 0.45, metalness: 0.1 })
        const lidMat = new THREE.MeshStandardMaterial({ color: 0xc0603f, roughness: 0.4, metalness: 0.12 })
        const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xe8b04b, roughness: 0.28, metalness: 0.4 })

        // Gift box
        const box = new THREE.Group()

        const base = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 2), baseMat)
        base.position.y = -0.15
        box.add(base)

        const lid = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 2.2), lidMat)
        lid.position.y = 0.85
        box.add(lid)

        // Crossing ribbons
        const ribV = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.05, 2.3), ribbonMat)
        ribV.position.y = 0.1
        box.add(ribV)
        const ribH = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.05, 0.35), ribbonMat)
        ribH.position.y = 0.1
        box.add(ribH)

        // Bow: two flattened rings + a center knot
        const loopGeo = new THREE.TorusGeometry(0.42, 0.12, 12, 32)
        const loopL = new THREE.Mesh(loopGeo, ribbonMat)
        loopL.position.set(-0.4, 1.28, 0)
        loopL.rotation.z = Math.PI / 2
        loopL.scale.set(1, 0.6, 1)
        box.add(loopL)
        const loopR = new THREE.Mesh(loopGeo, ribbonMat)
        loopR.position.set(0.4, 1.28, 0)
        loopR.rotation.z = Math.PI / 2
        loopR.scale.set(1, 0.6, 1)
        box.add(loopR)
        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), ribbonMat)
        knot.position.y = 1.28
        box.add(knot)

        box.rotation.x = -0.15
        scene.add(box)

        // Mouse-reactive tilt
        const onMove = (e) => {
          const nx = (e.clientX / window.innerWidth - 0.5) * 2
          const ny = (e.clientY / window.innerHeight - 0.5) * 2
          target.ry = 0.6 + nx * 0.6
          target.rx = -0.15 + ny * 0.3
        }
        window.addEventListener('mousemove', onMove, { passive: true })

        let t = 0
        const animate = () => {
          frameId = requestAnimationFrame(animate)
          t += 0.004
          // continuous gentle spin, easing toward the mouse target
          box.rotation.y += (target.ry + t - box.rotation.y) * 0.05
          box.rotation.x += (target.rx - box.rotation.x) * 0.05
          box.position.y = Math.sin(t * 4) * 0.08 // soft bob
          renderer.render(scene, camera)
        }
        animate()

        const onResize = () => {
          const w = mount.clientWidth, h = mount.clientHeight
          if (!w || !h) return
          camera.aspect = w / h
          camera.updateProjectionMatrix()
          renderer.setSize(w, h)
        }
        window.addEventListener('resize', onResize)

        cleanup = () => {
          window.removeEventListener('mousemove', onMove)
          window.removeEventListener('resize', onResize)
        }
      })
      .catch(() => {}) // if the CDN fails, the hero simply shows without the 3D box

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
