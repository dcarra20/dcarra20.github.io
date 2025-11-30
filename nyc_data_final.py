"""
Creates nyc_data.json
"""
import pandas as pd
import json
import re

# Load data
asthma_df = pd.read_csv('NYC Adults with asthma.csv')
pm25_df = pd.read_csv('NYC Fine particles.csv')
ozone_df = pd.read_csv('NYC Asthma emergency departments visits due to Ozone.csv')

def extract_first_number(val):
    """Extract first number from strings like '20.7 (17.8, 24.0)'"""
    if pd.isna(val):
        return None
    match = re.search(r'(\d+\.?\d*)', str(val))
    return float(match.group(1)) if match else None

def extract_year(period_str):
    """Extract year from time period string"""
    if pd.isna(period_str):
        return None
    years = re.findall(r'\d{4}', str(period_str))
    if len(years) == 2:
        return (int(years[0]) + int(years[1])) // 2
    elif len(years) == 1:
        return int(years[0])
    return None

def get_borough_from_geocode(geocode):
    """Determine borough from GEOCODE starting digit"""
    if pd.isna(geocode):
        return None
    geocode_str = str(int(geocode))
    borough_map = {
        '1': 'Bronx',
        '2': 'Brooklyn',
        '3': 'Manhattan',
        '4': 'Queens',
        '5': 'Staten Island'
    }
    return borough_map.get(geocode_str[0], None)

def fix_geography_name(geo_name):
    """Standardize geography names to match TopoJSON"""
    if pd.isna(geo_name):
        return None
    geo_lower = str(geo_name).lower().strip()
    fixes = {
        'fordham - bronx pk': 'fordham - bronx park',
        'downtown - heights - slope': 'downtown  - heights - slope',
        'gramercy park - murray hill': 'gramercy park -  murray hill',
        'port richmond': 'port  richmond',
        'rockaways': 'rockaway',
        'washington heights': 'washington heights - inwood'
    }
    return fixes.get(geo_lower, geo_lower)

# Process Ozone data
print("\n1. Processing Ozone data...")
uhf42_ozone = ozone_df[ozone_df['GeoType'] == 'UHF42'].copy()
uhf42_ozone['Ozone_Year'] = uhf42_ozone['TimePeriod'].apply(extract_year)
uhf42_ozone['Ozone_ED_rate'] = uhf42_ozone['Estimated annual rate (age 18+) per 100,000 adults']
uhf42_ozone['Borough'] = uhf42_ozone['GeoID'].apply(get_borough_from_geocode)
uhf42_ozone['Geography_fixed'] = uhf42_ozone['Geography'].apply(fix_geography_name)
uhf42_ozone['geo_key'] = uhf42_ozone['Geography_fixed']

# Process PM2.5 data
print("2. Processing PM2.5 data...")
uhf42_pm25 = pm25_df[pm25_df['GeoType'] == 'UHF42'].copy()
uhf42_pm25['PM25_Year'] = uhf42_pm25['TimePeriod']
uhf42_pm25['Geography_fixed'] = uhf42_pm25['Geography'].apply(fix_geography_name)
uhf42_pm25['geo_key'] = uhf42_pm25['Geography_fixed']
uhf42_pm25['PM25'] = uhf42_pm25['Annual mean mcg/m3']

# Create all combinations of geo_key x ozone_year x pm25_year
print("3. Creating combined dataset...")
import itertools

geographies = uhf42_ozone[['geo_key', 'Geography', 'Borough']].drop_duplicates()
ozone_years = sorted(uhf42_ozone['Ozone_Year'].dropna().unique())
pm25_years = sorted(uhf42_pm25['PM25_Year'].unique())

# Create ozone lookup
ozone_lookup = uhf42_ozone.set_index(['geo_key', 'Ozone_Year'])['Ozone_ED_rate'].to_dict()

# Create PM2.5 lookup
pm25_lookup = uhf42_pm25.set_index(['geo_key', 'PM25_Year'])['PM25'].to_dict()

# Build result with all combinations
results = []
for _, geo_row in geographies.iterrows():
    for ozone_yr in ozone_years:
        for pm25_yr in pm25_years:
            ozone_val = ozone_lookup.get((geo_row['geo_key'], ozone_yr))
            pm25_val = pm25_lookup.get((geo_row['geo_key'], pm25_yr))
            
            if ozone_val is not None and pm25_val is not None:
                results.append({
                    'geo_key': geo_row['geo_key'],
                    'Geography': geo_row['Geography'],
                    'Borough': geo_row['Borough'],
                    'Ozone_Year': int(ozone_yr),
                    'PM25_Year': int(pm25_yr),
                    'Ozone_ED_rate': float(ozone_val),
                    'PM25': float(pm25_val)
                })

result_df = pd.DataFrame(results)
result_df.to_json('nyc_data.json', orient='records', indent=2)

print(f"\n Created nyc_data.json with separate year columns!")
print(f"   Total records: {len(result_df):,}")
print(f"   Ozone years: {[int(y) for y in ozone_years]}")
print(f"   PM2.5 years: {[int(y) for y in pm25_years]}")
print(f"   Neighborhoods: {len(geographies)}")