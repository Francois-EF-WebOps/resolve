export default function App() {
  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Resolve home">resolve<span>.</span></a>
        <span className="privacy-note">Your workspace · stored on this device</span>
      </header>
      <section className="welcome">
        <p className="eyebrow">A clearer way forward</p>
        <h1>Bring the problem into focus.</h1>
        <p className="intro">
          Organise what happened, keep the evidence together, and work out what
          needs to happen next.
        </p>
        <div className="starter-panel">
          <div>
            <h2>Start with the situation</h2>
            <p>Your case workspace is being built. This first scaffold establishes
              the product structure and privacy boundaries before case data is stored.</p>
          </div>
          <span className="status">Web v0.1 · foundation</span>
        </div>
      </section>
      <footer>
        Resolve helps you organise information and prepare communications. It
        does not provide legal representation or guarantee an outcome.
      </footer>
    </main>
  );
}
