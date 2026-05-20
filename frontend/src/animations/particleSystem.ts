export type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
}

export function stepParticles(particles: Particle[], width: number, height: number) {
  for (const p of particles) {
    p.x += p.vx
    p.y += p.vy
    p.life -= 1

    if (p.x < 0 || p.x > width) p.vx *= -1
    if (p.y < 0 || p.y > height) p.vy *= -1
  }
}
