# NYC Air Quality Embeddings Explorer

## CS 424 - Assignment 4: Interactive Embedding Visualization

### Dataset Description

This project analyzes NYC air quality data from the NYC Environment & Health Data Portal, focusing on the relationship between air pollutants and respiratory health outcomes across 42 neighborhoods.

**Data Sources:**
- **Fine Particulate Matter (PM2.5)**: Annual mean concentrations (µg/m³) from 2015-2023
- **Ozone-Related ER Visits**: Emergency department visit rates due to ozone (per 100,000 adults, 18+) for years 2006, 2010, 2013, 2016, 2018
- **Geographic Data**: NYC neighborhood boundaries with TopoJSON geometry

**Key Attributes:**
- 42 neighborhoods across 5 boroughs (Bronx, Brooklyn, Manhattan, Queens, Staten Island)
- 1,890 total records (neighborhood × year combinations)
---

## Embedding Construction

**Features Used (15 dimensions):**
1. **Ozone Metrics**: mean, std, min, max of ER visit rates
2. **PM2.5 Metrics**: mean, std, min, max of concentrations
3. **Derived Features**:
   - Air quality score (normalized combination of both pollutants)
   - Pollution variability (sum of standard deviations)
4. **Borough Encoding**: One-hot encoded (5 dimensions)

**Dimensionality Reduction:**
   - **PCA**: 2 components, 70.0% variance explained
   - **t-SNE**: perplexity=30, random_state=42

**Rationale:**
The approach aggregates temporal data to create one embedding per neighborhood. Features capture mean and variability of pollutants. Borough encoding helps preserve geographic patterns two records are considered similar if they have comparable pollution levels, variability patterns, and geographic proximity.

**Results:**
- PCA showed clear separation along first component (high vs low pollution)
- t-SNE captured borough-specific patterns with neighborhoods clustered tightly and high variability
---

### Refinements with UMAP

**Changes Made:**

1. **Added interaction term**: `pollution_interaction = Ozone_ED_rate_mean × PM25_mean`
   - Captures joint effects of multiple pollutants
2. **Added range features**: `ozone_range = max - min`, `pm25_range = max - min`
   - Measures temporal stability of air quality
3. **Introduced UMAP**: n_neighbors=15, min_dist=0.1
   - Better preserves both local and global structure
4. **Reduced feature set**: Removed redundant min/max in favor of range

**Final Feature Set (14 dimensions):**

- Ozone_ED_rate_mean, Ozone_ED_rate_std
- PM25_mean, PM25_std
- air_quality_score, pollution_variability
- **pollution_interaction**
- **ozone_range, pm25_range** 
- Borough one-hot encoding 

**Effect on Visualizations:**

- **Better cluster separation**: High-pollution neighborhoods (i.e. Central Bronx, Central Harlem) clearly separated from low-pollution areas (i.e. Bayside, Staten Island)
- **Borough patterns**: Outer borough neighborhoods cluster together; Manhattan shows more internal variability
- **Easier outlier identification**: Neighborhoods like Hunts Point-Mott Haven (high Ozone + PM2.5) stand out
- **UMAP advantages**: More compact, interpretable clusters compared to t-SNE's scattered layout

**Dimensionality Reduction Comparison:**

- **PCA (67.3% variance)**: Linear, interpretable axes, but misses nonlinear patterns
- **t-SNE**: Good local structure but distorts global relationships as not all neighborhoods have constant levels of pollutants in their contained neighborhoods
- **UMAP**: Best balance of local and global structure and creates a more clear structure for analysis

---

## HTML Interface Organization

The visualization interface consists of 6 coordinated views organized in a responsive grid:

### Main View
   **Embedding Scatterplot**: Shows all 42 neighborhoods in 2D projection space
      - X/Y axes: UMAP/PCA/t-SNE dimensions (user-selectable to see different embeddings)
      - Size: Air quality score (larger circle = worse pollution)
      - Color: Borough
      - Interaction: Click to select neighborhoods; selection effect scatter plot and NYC Maps
   **Borough Bar Chart**: Counts of neighborhoods per borough
      - Provides borough-level overview
      - Highlights selected borough

### Attribute Views 
   **Ozone Distribution**: Histogram of ER visit rates
   **PM2.5 Distribution**: Histogram of fine particle concentrations
      - Both respond to selections from embedding plot
      - Highlight selected neighborhoods in color
  
### Spatial Views
   **Ozone Map**: Choropleth showing ER visit rates
   **PM2.5 Map**: Choropleth showing concentrations 
      - Geographic context for embedding patterns
      - Bidirectional linking with embedding view

### Controls

- **Method Selector**: Toggle between UMAP (recommended), PCA, t-SNE projections
- All views update dynamically based on selection

### Interaction Design

- **Shared selection**: Parameter `neighborhood_select` links all views
- **Visual feedback**: Selected points show full opacity and are linked to the spatial vizualizations
- **Tooltips**: Hover for detailed neighborhood statistics
- **Responsive layout**: Grid adapts to screen size (3→2→1 columns)

---

## Key Findings

### Discovered Clusters

1. **High-Pollution Cluster** (top-right in UMAP):

   - Central Bronx neighborhoods (i.e. Hunts Point, Morrisania, Highbridge), Central and East Harlem
   - High Ozone ER rates (about 80-120 per 100k people), and elevated levels of PM2.5 (8-10 µg/m³)

2. **Low-Pollution Cluster** (bottom-left in UMAP):

   - Outer Queens (i.e. Bayside, Flushing) and Staten Island
   - Low Ozone ER rates (<20 per 100k people), lower levels of PM2.5 (6-7 µg/m³)

3. **Mixed Areas** (center):
   - Most of Brooklyn, Queens, and Manhattan (excluding Harlem)
   - Moderate pollution levels, with high variability on ER rates

### Patterns & Outliers
 
- **Borough effects**: Strong geographic clustering, especially for Bronx (high pollution) and Staten Island (low pollution)
- **Temporal stability**: Neighborhoods in center of embedding show higher year-to-year variation
- **Correlation**: Clear positive relationship between PM2.5 and Ozone ER visits (visible in scatterplot)
- **Hunts Point-Mott Haven**: Extreme outlier with highest combined pollution
- **Staten Island clusters**: Geographically and air-quality-wise distinct from other boroughs (Overall less pollution)

---

## Files

### Code

- `create_embeddings_2d.py`: Refined embeddings
- `index.html`: Main HTML structure
- `style.css`: Responsive grid layout and styling
- `script.js`: Vega-Lite specifications and interaction logic

### Data

- `embeddings_2d.csv`: Combined projections (126 rows = 42 × 3 methods)
- `nyc_data.json`: Original combined dataset (1,890 records)
- `nyc_topo.json`: TopoJSON geometry for maps

---

## Local or Global

**Start a local server**:

   ```bash
   python -m http.server 8000
   ```
   **Open in browser**:
   ```
   http://localhost:8000/index.html
   ```
or 

  **Open in browser**:
  ```
   https://dcarra20.github.io/dcarra20-nyc-air-pollution.github.io/
  ```  

**Interact with visualizations**:
   - Select projection method from dropdown
   - Click neighborhoods in embedding plot
   - Observe linked view update across scatterplot and map visuals

---

## Technologies Used

- **Python**: Data processing, scikit-learn, UMAP
- **Vega-Lite**: Declarative visualization specifications
- **JavaScript**: Dynamic view updates and interaction
- **HTML/CSS**: Responsive UI layout
---

## Data Attribution

Data sourced from NYC Environment & Health Data Portal (https://a816-dohbesp.nyc.gov/IndicatorPublic/)

- Air Quality Program
- Ozone-Related Asthma ER Visits
- Fine Particulate Matter (PM2.5)

---

_CS 424 - Visualization & Visual Analytics - Fall 2025_
