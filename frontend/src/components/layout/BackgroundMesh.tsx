export default function BackgroundMesh() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-mesh" />
      <div className="absolute inset-0 opacity-60">
        <div className="absolute -left-24 top-24 h-64 w-64 rounded-full bg-[color:rgba(0,217,255,0.10)] blur-3xl animate-floatSlow" />
        <div className="absolute right-[-60px] top-[-40px] h-80 w-80 rounded-full bg-[color:rgba(245,158,11,0.08)] blur-3xl animate-floatSlow2" />
        <div className="absolute left-1/2 bottom-[-120px] h-96 w-96 -translate-x-1/2 rounded-full bg-[color:rgba(99,102,241,0.08)] blur-3xl animate-floatSlow3" />
      </div>
      <div className="scanlines" />
      <div className="absolute inset-0 opacity-[0.06] bg-noise" />
    </div>
  )
}
