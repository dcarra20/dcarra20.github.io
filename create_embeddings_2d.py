"""
Assignment 4 - Iteration 2: UMAP + Refined Features
Improves embeddings with better dimensionality reduction and feature engineering
"""
import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE
import umap
import json

# Load data
df = pd.read_json('nyc_data.json')
print(f"\nLoaded {len(df):,} records")

# Aggregate by neighborhood
agg_df = df.groupby(['geo_key', 'Geography', 'Borough']).agg({
    'Ozone_ED_rate': ['mean', 'std', 'min', 'max'],
    'PM25': ['mean', 'std', 'min', 'max'],
}).reset_index()

agg_df.columns = ['_'.join(col).strip('_') if col[1] else col[0] 
                  for col in agg_df.columns.values]

print(f"Aggregated to {len(agg_df)} neighborhoods")


print("Adding interaction terms")
agg_df['pollution_interaction'] = (
    agg_df['Ozone_ED_rate_mean'] * agg_df['PM25_mean']
)

print("Adding normalized ranges")
agg_df['ozone_range'] = agg_df['Ozone_ED_rate_max'] - agg_df['Ozone_ED_rate_min']
agg_df['pm25_range'] = agg_df['PM25_max'] - agg_df['PM25_min']

print("Adding air quality score")
agg_df['air_quality_score'] = (
    (agg_df['Ozone_ED_rate_mean'] / agg_df['Ozone_ED_rate_mean'].max()) + 
    (agg_df['PM25_mean'] / agg_df['PM25_mean'].max())
) / 2

print("Adding pollution variability")
agg_df['pollution_variability'] = (
    agg_df['Ozone_ED_rate_std'] + agg_df['PM25_std']
)

# One-hot encode Borough
borough_dummies = pd.get_dummies(agg_df['Borough'], prefix='borough')
agg_df = pd.concat([agg_df, borough_dummies], axis=1)

# REFINED FEATURE SET
feature_cols = [
    'Ozone_ED_rate_mean', 'Ozone_ED_rate_std',
    'PM25_mean', 'PM25_std',
    'air_quality_score', 'pollution_variability',
    'pollution_interaction',  # NEW
    'ozone_range', 'pm25_range'  # NEW
] + list(borough_dummies.columns)

print(f"\n4. Building refined embeddings with {len(feature_cols)} features")

# Create embeddings dataframe
embeddings_df = agg_df[['geo_key', 'Geography', 'Borough']].copy()
for col in feature_cols:
    embeddings_df[col] = agg_df[col]

# Normalize
X = agg_df[feature_cols].values
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# PCA
print("\n5. PCA (for comparison)...")
pca = PCA(n_components=2, random_state=42)
X_pca = pca.fit_transform(X_scaled)
print(f"   Variance explained: {sum(pca.explained_variance_ratio_):.3f}")

pca_df = agg_df[['geo_key', 'Geography', 'Borough', 
                  'Ozone_ED_rate_mean', 'PM25_mean', 'air_quality_score']].copy()
pca_df['x'] = X_pca[:, 0]
pca_df['y'] = X_pca[:, 1]
pca_df['method'] = 'PCA'

# UMAP (NEW!)
print("\n6. UMAP (NEW - better clustering)...")
print("   Parameters: n_neighbors=15, min_dist=0.1")
umap_reducer = umap.UMAP(n_neighbors=15, min_dist=0.1, random_state=42)
X_umap = umap_reducer.fit_transform(X_scaled)

umap_df = agg_df[['geo_key', 'Geography', 'Borough', 
                   'Ozone_ED_rate_mean', 'PM25_mean', 'air_quality_score']].copy()
umap_df['x'] = X_umap[:, 0]
umap_df['y'] = X_umap[:, 1]
umap_df['method'] = 'UMAP'

# t-SNE
print("\n7. t-SNE (for comparison)...")
tsne = TSNE(n_components=2, random_state=42, perplexity=15)
X_tsne = tsne.fit_transform(X_scaled)

tsne_df = agg_df[['geo_key', 'Geography', 'Borough', 
                   'Ozone_ED_rate_mean', 'PM25_mean', 'air_quality_score']].copy()
tsne_df['x'] = X_tsne[:, 0]
tsne_df['y'] = X_tsne[:, 1]
tsne_df['method'] = 't-SNE'

# Combine all three
combined_df = pd.concat([pca_df, tsne_df, umap_df], ignore_index=True)
combined_df.to_csv('embeddings_2d.csv', index=False)
print(f"\nSaved embeddings_2d.csv (PCA, t-SNE, UMAP)")

print("\n" + "="*60)
print("FILES CREATED:")
print("="*60)  
print("embeddings_2d.csv - All three methods combined")
