# NYC Air Quality Embeddings Explorer

## CS 424 - Assignment 4: Interactive Embedding Visualization

### Dataset Description

This project analyzes NYC air quality data from the NYC Environment & Health Data Portal, focusing on the relationship between air pollutants and respiratory health outcomes across 42 neighborhoods (UHF42 districts).

**Data Sources:**

- **Fine Particulate Matter (PM2.5)**: Annual mean concentrations (µg/m³) from 2015-2023
- **Ozone-Related ER Visits**: Emergency department visit rates due to ozone (per 100,000 adults, 18+) for years 2006, 2010, 2013, 2016, 2018
- **Geographic Data**: NYC neighborhood boundaries with TopoJSON geometry

**Key Attributes:**

- 42 neighborhoods across 5 boroughs (Bronx, Brooklyn, Manhattan, Queens, Staten Island)
- 1,890 total records (neighborhood × year combinations)
- Temporal coverage: 2006-2023

---

## Embedding Construction

### Iteration 1: Initial Feature Set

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
The initial approach aggregates temporal data to create one embedding per neighborhood. Features capture both central tendency (means) and variability (std, range) of pollutants. Borough encoding helps preserve geographic patterns. Two records are considered similar if they have comparable pollution levels, variability patterns, and geographic proximity.

**Results:**

- PCA showed clear separation along first component (high vs low pollution)
- Second component captured borough-specific patterns
- Some neighborhoods clustered tightly, others scattered (high variability)

---

### Iteration 2: Refined Features + UMAP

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
- **pollution_interaction** (NEW)
- **ozone_range, pm25_range** (NEW)
- Borough one-hot encoding (5 dimensions)

**Why These Changes:**

- **Problem in Iteration 1**: Clusters weren't well-separated by pollution severity; neighborhoods with similar temporal patterns appeared distant
- **Interaction terms**: Research shows synergistic effects of multiple air pollutants on respiratory health
- **Range features**: Neighborhoods with stable vs. fluctuating pollution have different health implications
- **UMAP**: Better than t-SNE for preserving meaningful clusters while maintaining neighborhood relationships

**Effect on Visualizations:**

- **Better cluster separation**: High-pollution neighborhoods (Central Bronx, Central Harlem) clearly separated from low-pollution areas (Bayside, Staten Island)
- **Borough patterns**: Outer borough neighborhoods cluster together; Manhattan shows more internal variability
- **Easier outlier identification**: Neighborhoods like Hunts Point-Mott Haven (high Ozone + PM2.5) stand out
- **UMAP advantages**: More compact, interpretable clusters compared to t-SNE's scattered layout

**Dimensionality Reduction Comparison:**

- **PCA (67.3% variance)**: Linear, interpretable axes, but misses nonlinear patterns
- **t-SNE**: Good local structure but can distort global relationships
- **UMAP (recommended)**: Best balance of local and global structure, clearer clusters

---

## HTML Interface Organization

The visualization interface consists of 6 coordinated views organized in a responsive grid:

### Main View (Top Left, Large)

**Embedding Scatterplot**: Shows all 42 neighborhoods in 2D projection space

- X/Y axes: UMAP/PCA/t-SNE dimensions (user-selectable)
- Size: Air quality score (larger = worse pollution)
- Color: Borough
- Interaction: Click to select neighborhoods; selection propagates to all views

### Attribute Views (Top Row)

1. **Ozone Distribution**: Histogram of ER visit rates
2. **PM2.5 Distribution**: Histogram of fine particle concentrations
   - Both respond to selections from embedding plot
   - Highlight selected neighborhoods in color

### Spatial Views (Bottom Row)

3. **Ozone Map**: Choropleth showing ER visit rates (2018 data)
4. **PM2.5 Map**: Choropleth showing concentrations (2023 data)
   - Geographic context for embedding patterns
   - Bidirectional linking with embedding view

### Detail View (Top Right)

5. **Borough Bar Chart**: Counts of neighborhoods per borough
   - Provides borough-level overview
   - Highlights selected borough

### Controls

- **Method Selector**: Toggle between UMAP, PCA, t-SNE projections
- All views update dynamically based on selection

### Interaction Design

- **Shared selection**: Parameter `neighborhood_select` links all views
- **Visual feedback**: Selected points show full opacity, stroke highlight
- **Tooltips**: Hover for detailed neighborhood statistics
- **Responsive layout**: Grid adapts to screen size (3→2→1 columns)

---

## Key Findings

### Discovered Clusters

1. **High-Pollution Cluster** (top-right in UMAP):

   - Central Bronx neighborhoods (Hunts Point, Morrisania, Highbridge)
   - Central Harlem
   - Characteristics: High Ozone ER rates (80-120 per 100k), elevated PM2.5 (8-10 µg/m³)

2. **Low-Pollution Cluster** (bottom-left in UMAP):

   - Outer Queens (Bayside, Flushing)
   - Staten Island neighborhoods
   - Characteristics: Low Ozone ER rates (<20 per 100k), low PM2.5 (6-7 µg/m³)

3. **Mixed/Transitional Areas** (center):
   - Parts of Brooklyn and Queens
   - Manhattan (excluding Central Harlem)
   - Moderate pollution levels, high variability

### Outliers

- **Hunts Point-Mott Haven**: Extreme outlier with highest combined pollution
- **Staten Island clusters**: Geographically and air-quality-wise distinct from other boroughs

### Patterns

- **Borough effects**: Strong geographic clustering, especially for Bronx (high pollution) and Staten Island (low pollution)
- **Temporal stability**: Neighborhoods in center of embedding show higher year-to-year variation
- **Correlation**: Clear positive relationship between PM2.5 and Ozone ER visits (visible in scatterplot from previous dashboard)

### Transitions

- Smooth gradient from high to low pollution rather than discrete boundaries
- Middle-income neighborhoods in Brooklyn/Queens show transitional characteristics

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

## Running Locally

1. **Start a local server**:

   ```bash
   python -m http.server 8000
   ```

2. **Open in browser**:

   ```
   http://localhost:8000/index.html
   ```

3. **Interact with visualizations**:
   - Select projection method from dropdown
   - Click neighborhoods in embedding plot
   - Observe linked updates across all views

---

## Technologies Used

- **Python**: Data processing, scikit-learn, UMAP
- **Vega-Lite**: Declarative visualization specifications
- **JavaScript**: Dynamic view updates and interaction
- **HTML/CSS**: Responsive layout

---

## Future Enhancements

- Add temporal animation slider to show air quality changes over time
- Include additional health outcome data (asthma prevalence)
- 3D projections for richer embedding exploration
- Cluster labeling with automatic neighborhood grouping
- Export selected neighborhoods for detailed analysis

---

## Data Attribution

Data sourced from NYC Environment & Health Data Portal (https://a816-dohbesp.nyc.gov/IndicatorPublic/)

- Air Quality Program
- Ozone-Related Asthma ER Visits
- Fine Particulate Matter (PM2.5)

---

_CS 424 - Visualization & Visual Analytics - Fall 2025_
