// Main visualization script
let currentMethod = "UMAP";
let currentOzoneYear = 2016;
let currentPM25Year = 2016;

// Store views for linking
let embeddingView = null;
let ozoneMapView = null;
let pm25MapView = null;

// Load data and initialize visualizations
async function init() {
  try {
    console.log("Initializing visualizations...");

    // Initialize all visualizations
    createEmbeddingPlot();
    createOzoneDistribution();
    createPM25Distribution();
    createOzoneMap();
    createPM25Map();
    createBoroughBar();
  } catch (error) {
    console.error("Error loading data:", error);
  }
}

// Setup linking between scatter plot and maps
function setupScatterMapLinking() {
  if (embeddingView && ozoneMapView && pm25MapView) {
    // Embedding plot → Maps
    embeddingView.addSignalListener("pts_tuple", function (name, value) {
      if (value) {
        ozoneMapView.signal("pts_tuple", value);
        ozoneMapView.runAsync();

        pm25MapView.signal("pts_tuple", value);
        pm25MapView.runAsync();
      }
    });

    // Ozone map → Embedding plot and PM2.5 map
    ozoneMapView.addSignalListener("pts_tuple", function (name, value) {
      if (value) {
        embeddingView.signal("pts_tuple", value);
        embeddingView.runAsync();

        pm25MapView.signal("pts_tuple", value);
        pm25MapView.runAsync();
      }
    });

    // PM2.5 map → Embedding plot and Ozone map
    pm25MapView.addSignalListener("pts_tuple", function (name, value) {
      if (value) {
        embeddingView.signal("pts_tuple", value);
        embeddingView.runAsync();

        ozoneMapView.signal("pts_tuple", value);
        ozoneMapView.runAsync();
      }
    });

    console.log("Scatter-map linking setup complete!");
  }
}

// 1. Main Embedding Scatterplot
function createEmbeddingPlot() {
  const spec = {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    title: {
      text: "Neighborhood Air Quality Embedding Space",
      subtitle:
        "Each point represents a NYC neighborhood. Color shows borough. Size shows air quality severity.",
      fontSize: 16,
    },
    width: 700,
    height: 500,
    data: { url: "embeddings_2d.csv" },
    transform: [{ filter: `datum.method == '${currentMethod}'` }],
    params: [
      {
        name: "pts",
        select: { type: "point", fields: ["geo_key"] },
      },
    ],
    mark: {
      type: "circle",
      tooltip: true,
    },
    encoding: {
      x: {
        field: "x",
        type: "quantitative",
        title: `${currentMethod} Dimension 1`,
        scale: { zero: false },
      },
      y: {
        field: "y",
        type: "quantitative",
        title: `${currentMethod} Dimension 2`,
        scale: { zero: false },
      },
      size: {
        field: "air_quality_score",
        type: "quantitative",
        title: "Air Quality Score",
        scale: { range: [100, 800] },
      },
      color: {
        field: "Borough",
        type: "nominal",
        title: "Borough",
        legend: null,
        scale: {
          domain: ["Bronx", "Brooklyn", "Manhattan", "Queens", "Staten Island"],
          range: ["#e74c3c", "#3498db", "#2ecc71", "#f39c12", "#9b59b6"],
        },
      },
      opacity: {
        condition: { param: "pts", value: 1 },
        value: 0.3,
      },
      strokeWidth: {
        condition: { param: "pts", value: 3 },
        value: 0,
      },
      stroke: {
        condition: { param: "pts", value: "black" },
        value: null,
      },
      tooltip: [
        { field: "Geography", title: "Neighborhood" },
        { field: "Borough" },
        {
          field: "Ozone_ED_rate_mean",
          title: "Avg Ozone ER Rate",
          format: ".1f",
        },
        { field: "PM25_mean", title: "Avg PM2.5", format: ".2f" },
        {
          field: "air_quality_score",
          title: "Air Quality Score",
          format: ".3f",
        },
      ],
    },
  };

  vegaEmbed("#embedding-plot", spec, { actions: false }).then(function (
    result
  ) {
    embeddingView = result.view;
    setupScatterMapLinking();
  });
}

// 2. Ozone Distribution (Histogram)
function createOzoneDistribution() {
  const spec = {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    title: "Ozone ER Visit Rate Distribution",
    width: 380,
    height: 250,
    data: { url: "embeddings_2d.csv" },
    transform: [{ filter: "datum.method == 'UMAP'" }],
    params: [
      {
        name: "pts",
        select: { type: "point", fields: ["geo_key"] },
      },
    ],
    mark: "bar",
    encoding: {
      x: {
        field: "Ozone_ED_rate_mean",
        type: "quantitative",
        bin: { maxbins: 15 },
        title: "Ozone ER Rate (per 100k)",
      },
      y: {
        aggregate: "count",
        title: "Number of Neighborhoods",
      },
      color: {
        condition: {
          param: "pts",
          field: "Borough",
          type: "nominal",
          scale: {
            domain: [
              "Bronx",
              "Brooklyn",
              "Manhattan",
              "Queens",
              "Staten Island",
            ],
            range: ["#e74c3c", "#3498db", "#2ecc71", "#f39c12", "#9b59b6"],
          },
        },
        value: "#95a5a6",
      },
      opacity: {
        condition: { param: "pts", value: 1 },
        value: 0.7,
      },
      tooltip: [
        { field: "Ozone_ED_rate_mean", title: "Ozone ER Rate", format: ".1f" },
        { field: "Geography", title: "Neighborhood" },
      ],
    },
  };

  vegaEmbed("#ozone-distribution", spec, { actions: false });
}

// 3. PM2.5 Distribution (Histogram)
function createPM25Distribution() {
  const spec = {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    title: "PM2.5 Concentration Distribution",
    width: 380,
    height: 250,
    data: { url: "embeddings_2d.csv" },
    transform: [{ filter: "datum.method == 'UMAP'" }],
    params: [
      {
        name: "pts",
        select: { type: "point", fields: ["geo_key"] },
      },
    ],
    mark: "bar",
    encoding: {
      x: {
        field: "PM25_mean",
        type: "quantitative",
        bin: { maxbins: 15 },
        title: "PM2.5 (µg/m³)",
      },
      y: {
        aggregate: "count",
        title: "Number of Neighborhoods",
      },
      color: {
        condition: {
          param: "pts",
          field: "Borough",
          type: "nominal",
          scale: {
            domain: [
              "Bronx",
              "Brooklyn",
              "Manhattan",
              "Queens",
              "Staten Island",
            ],
            range: ["#e74c3c", "#3498db", "#2ecc71", "#f39c12", "#9b59b6"],
          },
        },
        value: "#95a5a6",
      },
      opacity: {
        condition: { param: "pts", value: 1 },
        value: 0.7,
      },
      tooltip: [
        { field: "PM25_mean", title: "PM2.5", format: ".2f" },
        { field: "Geography", title: "Neighborhood" },
      ],
    },
  };

  vegaEmbed("#pm25-distribution", spec, { actions: false });
}

// 4. Ozone Map (Choropleth)
function createOzoneMap() {
  const spec = {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    title: `Ozone ER Visit Rate (${currentOzoneYear})`,
    width: 550,
    height: 350,
    data: { url: "nyc_data.json" },
    transform: [
      { filter: `datum.Ozone_Year == ${currentOzoneYear}` },
      { filter: `datum.PM25_Year == ${currentPM25Year}` },
      {
        lookup: "geo_key",
        from: {
          data: {
            url: "nyc_topo.json",
            format: { type: "topojson", feature: "collection" },
          },
          key: "properties.geo_key",
          fields: ["type", "properties", "geometry"],
        },
      },
    ],
    params: [
      {
        name: "pts",
        select: { type: "point", fields: ["geo_key"] },
      },
    ],
    mark: { type: "geoshape", stroke: "white", strokeWidth: 0.5 },
    projection: { type: "mercator" },
    encoding: {
      color: {
        field: "Ozone_ED_rate",
        type: "quantitative",
        title: "Ozone ER Rate",
        scale: { scheme: "reds", domain: [0, 130] },
      },
      strokeWidth: {
        condition: { param: "pts", value: 3 },
        value: 0.5,
      },
      opacity: {
        condition: { param: "pts", value: 1 },
        value: 0.8,
      },
      tooltip: [
        { field: "Geography", title: "Neighborhood" },
        { field: "Borough" },
        { field: "Ozone_ED_rate", title: "Ozone ER Rate", format: ".1f" },
      ],
    },
  };

  vegaEmbed("#ozone-map", spec, { actions: false }).then(function (result) {
    ozoneMapView = result.view;
    setupScatterMapLinking();
  });
}

// 5. PM2.5 Map (Choropleth)
function createPM25Map() {
  const spec = {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    title: `PM2.5 Concentration (${currentPM25Year})`,
    width: 550,
    height: 350,
    data: { url: "nyc_data.json" },
    transform: [
      { filter: `datum.Ozone_Year == ${currentOzoneYear}` },
      { filter: `datum.PM25_Year == ${currentPM25Year}` },
      {
        lookup: "geo_key",
        from: {
          data: {
            url: "nyc_topo.json",
            format: { type: "topojson", feature: "collection" },
          },
          key: "properties.geo_key",
          fields: ["type", "properties", "geometry"],
        },
      },
    ],
    params: [
      {
        name: "pts",
        select: { type: "point", fields: ["geo_key"] },
      },
    ],
    mark: { type: "geoshape", stroke: "white", strokeWidth: 0.5 },
    projection: { type: "mercator" },
    encoding: {
      color: {
        field: "PM25",
        type: "quantitative",
        title: "PM2.5 (µg/m³)",
        scale: { scheme: "viridis", domain: [6, 12] },
      },
      strokeWidth: {
        condition: { param: "pts", value: 3 },
        value: 0.5,
      },
      opacity: {
        condition: { param: "pts", value: 1 },
        value: 0.8,
      },
      tooltip: [
        { field: "Geography", title: "Neighborhood" },
        { field: "Borough" },
        { field: "PM25", title: "PM2.5", format: ".2f" },
      ],
    },
  };

  vegaEmbed("#pm25-map", spec, { actions: false }).then(function (result) {
    pm25MapView = result.view;
    setupScatterMapLinking();
  });
}

// 6. Borough Bar Chart
function createBoroughBar() {
  const spec = {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    title: "Neighborhoods per Borough",
    width: 300,
    height: 450,
    data: { url: "embeddings_2d.csv" },
    transform: [{ filter: "datum.method == 'UMAP'" }],
    params: [
      {
        name: "pts",
        select: { type: "point", fields: ["geo_key"] },
      },
    ],
    mark: "bar",
    encoding: {
      y: {
        field: "Borough",
        type: "nominal",
        title: null,
        sort: "-x",
      },
      x: {
        aggregate: "count",
        title: "Count",
      },
      color: {
        field: "Borough",
        type: "nominal",
        legend: null,
        scale: {
          domain: ["Bronx", "Brooklyn", "Manhattan", "Queens", "Staten Island"],
          range: ["#e74c3c", "#3498db", "#2ecc71", "#f39c12", "#9b59b6"],
        },
      },
      opacity: {
        condition: { param: "pts", value: 1 },
        value: 0.7,
      },
      tooltip: [
        { field: "Borough" },
        { aggregate: "count", title: "Neighborhoods" },
      ],
    },
  };

  vegaEmbed("#borough-bar", spec, { actions: false });
}

// Handle method selection change
document
  .getElementById("methodSelect")
  .addEventListener("change", function (e) {
    currentMethod = e.target.value;
    createEmbeddingPlot();
  });

// Handle Ozone year selection change
document
  .getElementById("ozoneYearSelect")
  .addEventListener("change", function (e) {
    currentOzoneYear = parseInt(e.target.value);
    createOzoneMap();
  });

// Handle PM2.5 year selection change
document
  .getElementById("pm25YearSelect")
  .addEventListener("change", function (e) {
    currentPM25Year = parseInt(e.target.value);
    createPM25Map();
  });

// Initialize on page load
window.addEventListener("DOMContentLoaded", init);
