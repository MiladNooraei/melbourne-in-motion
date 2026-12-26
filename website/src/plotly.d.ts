declare module "plotly.js-gl3d-dist-min" {
  const Plotly: {
    newPlot: (
      el: HTMLElement,
      data: unknown[],
      layout: Record<string, unknown>,
      config: Record<string, unknown>,
    ) => Promise<unknown>;
    update: (
      el: HTMLElement,
      data: Record<string, unknown>,
      layout: Record<string, unknown>,
      traces: number[],
    ) => Promise<unknown>;
    relayout: (
      el: HTMLElement,
      layout: Record<string, unknown>,
    ) => Promise<unknown>;
    restyle: (
      el: HTMLElement,
      update: Record<string, unknown>,
      traces: number[],
    ) => Promise<unknown>;
    purge: (el: HTMLElement) => void;
    Plots: { resize: (el: HTMLElement) => void };
  };
  export default Plotly;
}
