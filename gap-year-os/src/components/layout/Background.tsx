/** The cinematic backdrop: drifting colour mesh, faint dot grid and film grain. */
export function Background() {
  return (
    <>
      <div className="bg-mesh" aria-hidden>
        <div className="blob blob-a" />
        <div className="blob blob-b" />
        <div className="blob blob-c" />
      </div>
      <div className="bg-grid" aria-hidden />
      <div className="bg-grain" aria-hidden />
    </>
  )
}
