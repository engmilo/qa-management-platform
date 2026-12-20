/**
 * Fixed ambient backdrop for the landing page: slow-drifting gradient orbs,
 * a fading grid, a faint star layer and a noise overlay for depth.
 * Purely decorative, non-interactive and hidden from assistive technology.
 */
export function AmbientBackground() {
  return (
    <div className="qmp-bg" aria-hidden="true">
      <div className="qmp-orb qmp-orb-1" />
      <div className="qmp-orb qmp-orb-2" />
      <div className="qmp-orb qmp-orb-3" />
      <div className="qmp-orb qmp-orb-4" />
      <div className="qmp-grid" />
      <div className="qmp-stars" />
      <div className="qmp-noise" />
    </div>
  );
}
