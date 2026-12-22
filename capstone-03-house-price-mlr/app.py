from pathlib import Path

import matplotlib.pyplot as plt
import matplotlib.ticker as mtick
import numpy as np
import pandas as pd
import streamlit as st
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

DATA_PATH = Path(__file__).parent / "housing.csv"

NUMERIC_FEATURES = [
    "bedrooms",
    "bathrooms",
    "sqft_living",
    "sqft_lot",
    "floors",
    "waterfront",
    "view",
    "condition",
    "sqft_basement",
    "yr_built",
    "is_renovated",
]
CATEGORICAL_FEATURES = ["statezip"]

FEATURE_LABELS = {
    "bedrooms": "Bedrooms",
    "bathrooms": "Bathrooms",
    "sqft_living": "Living area (sqft)",
    "sqft_lot": "Lot size (sqft)",
    "floors": "Floors",
    "waterfront": "Waterfront",
    "view": "View rating",
    "condition": "Condition",
    "sqft_basement": "Basement (sqft)",
    "yr_built": "Year built",
    "is_renovated": "Renovated",
}


@st.cache_data
def load_and_clean_data(
    path: Path,
) -> tuple[pd.DataFrame, pd.DataFrame, dict[str, int | float]]:
    """Load housing.csv, engineer is_renovated, and filter invalid/extreme rows."""
    raw_df = pd.read_csv(path)
    raw_df["is_renovated"] = (raw_df["yr_renovated"] > 0).astype(int)

    zero_price = int((raw_df["price"] <= 0).sum())
    df_valid = raw_df[raw_df["price"] > 0].copy()

    zero_rooms = int(
        ((df_valid["bedrooms"] <= 0) | (df_valid["bathrooms"] <= 0)).sum()
    )
    df_valid = df_valid[(df_valid["bedrooms"] > 0) & (df_valid["bathrooms"] > 0)].copy()

    p99 = float(df_valid["price"].quantile(0.99))
    above_p99 = int((df_valid["price"] > p99).sum())
    clean_df = df_valid[df_valid["price"] <= p99].copy().reset_index(drop=True)

    summary = {
        "raw_rows": int(len(raw_df)),
        "clean_rows": int(len(clean_df)),
        "removed_rows": int(len(raw_df) - len(clean_df)),
        "zero_price": zero_price,
        "zero_rooms": zero_rooms,
        "above_p99": above_p99,
        "p99_threshold": p99,
    }
    return raw_df, clean_df, summary


@st.cache_resource
def train_model(
    df: pd.DataFrame,
) -> tuple[Pipeline, dict[str, float], pd.DataFrame, pd.DataFrame]:
    """Train an 80/20 Multiple Linear Regression pipeline and return artifacts."""
    X = df[NUMERIC_FEATURES + CATEGORICAL_FEATURES]
    y = df["price"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), NUMERIC_FEATURES),
            (
                "cat",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False),
                CATEGORICAL_FEATURES,
            ),
        ]
    )

    pipeline = Pipeline(
        steps=[
            ("preprocess", preprocessor),
            ("model", LinearRegression()),
        ]
    )
    pipeline.fit(X_train, y_train)

    y_pred = pipeline.predict(X_test)
    r2 = float(r2_score(y_test, y_pred))
    n_test = len(y_test)
    p_features = pipeline.named_steps["preprocess"].transform(X_test[:1]).shape[1]
    adj_r2 = 1.0 - (1.0 - r2) * (n_test - 1) / max(1, n_test - p_features - 1)

    metrics = {
        "r2": r2,
        "adj_r2": float(adj_r2),
        "mae": float(mean_absolute_error(y_test, y_pred)),
        "rmse": float(np.sqrt(mean_squared_error(y_test, y_pred))),
        "train_size": int(len(X_train)),
        "test_size": int(n_test),
        "num_encoded_features": int(p_features),
    }

    city_lookup = df.loc[X_test.index, "city"].to_numpy()
    test_results = pd.DataFrame(
        {
            "City": city_lookup,
            "ZIP": X_test["statezip"].to_numpy(),
            "Sqft": X_test["sqft_living"].to_numpy().astype(int),
            "Actual": np.round(y_test.to_numpy(), 0).astype(int),
            "Predicted": np.round(y_pred, 0).astype(int),
            "Residual": np.round(y_test.to_numpy() - y_pred, 0).astype(int),
        }
    ).reset_index(drop=True)

    coef_values = pipeline.named_steps["model"].coef_[: len(NUMERIC_FEATURES)]
    coef_df = (
        pd.DataFrame(
            {
                "Feature": [FEATURE_LABELS[col] for col in NUMERIC_FEATURES],
                "ImpactPerSD": coef_values,
            }
        )
        .sort_values("ImpactPerSD", key=lambda s: s.abs(), ascending=True)
        .reset_index(drop=True)
    )

    return pipeline, metrics, test_results, coef_df


def _find_comparables(
    df: pd.DataFrame,
    city: str,
    sqft_living: int,
    bedrooms: int,
    bathrooms: float,
    limit: int = 5,
) -> pd.DataFrame:
    """Return the closest historical sales in the selected city."""
    pool = df[df["city"] == city].copy()
    if len(pool) < limit:
        pool = df.copy()

    sqft_scale = max(float(pool["sqft_living"].std()), 250.0)
    dist = (
        ((pool["sqft_living"] - sqft_living) / sqft_scale) ** 2
        + 0.45 * (pool["bedrooms"] - bedrooms) ** 2
        + 0.35 * (pool["bathrooms"] - bathrooms) ** 2
    )
    pool = pool.assign(_dist=dist).sort_values("_dist").head(limit)
    return pd.DataFrame(
        {
            "Street": pool["street"].to_numpy(),
            "ZIP": pool["statezip"].to_numpy(),
            "Sqft": pool["sqft_living"].astype(int).to_numpy(),
            "Beds": pool["bedrooms"].astype(int).to_numpy(),
            "Baths": np.round(pool["bathrooms"].to_numpy(), 2),
            "Built": pool["yr_built"].astype(int).to_numpy(),
            "Sale Price": pool["price"].map(lambda v: f"${v:,.0f}").to_numpy(),
            "$/sqft": (pool["price"] / pool["sqft_living"])
            .map(lambda v: f"${v:,.0f}")
            .to_numpy(),
        }
    )


def _style_axis(ax: plt.Axes) -> None:
    ax.set_facecolor("white")
    ax.grid(True, linestyle="--", linewidth=0.6, color="#e2e8f0", zorder=0)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color("#cbd5e1")
    ax.spines["bottom"].set_color("#cbd5e1")
    ax.tick_params(colors="#475569", labelsize=8.6)


def _format_k(val: float, _pos: int | None = None) -> str:
    if abs(val) >= 1_000_000:
        return f"${val / 1_000_000:.2f}M".replace(".00M", "M")
    if abs(val) >= 1_000:
        return f"${val / 1_000:.0f}k"
    return f"${val:.0f}"


def build_overview_plot(
    df: pd.DataFrame,
    test_results: pd.DataFrame,
    city: str,
    predicted_price: float,
    mae: float,
    r2: float,
) -> plt.Figure:
    """Two-panel hero figure: city price position + test actual vs. predicted."""
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(9.4, 4.35), dpi=150)
    fig.patch.set_facecolor("white")

    # Panel 1: Selected city sale price distribution with estimate & MAE band
    _style_axis(ax1)
    city_prices = df.loc[df["city"] == city, "price"]
    city_median = float(city_prices.median())
    bins = min(22, max(8, len(city_prices) // 18))

    low_band = max(0.0, predicted_price - mae)
    high_band = predicted_price + mae
    ax1.axvspan(
        low_band,
        high_band,
        color="#fecaca",
        alpha=0.35,
        label="Range (+/- MAE)",
        zorder=1,
    )
    ax1.hist(
        city_prices,
        bins=bins,
        color="#94a3b8",
        alpha=0.82,
        edgecolor="white",
        linewidth=0.6,
        label=f"{city} sales (n={len(city_prices)})",
        zorder=2,
    )
    ax1.axvline(
        city_median,
        color="#1e3a8a",
        linestyle="--",
        linewidth=1.9,
        label=f"Median ({_format_k(city_median)})",
        zorder=3,
    )
    ax1.axvline(
        predicted_price,
        color="#dc2626",
        linestyle="-",
        linewidth=2.2,
        label=f"Estimate ({_format_k(predicted_price)})",
        zorder=4,
    )
    ax1.xaxis.set_major_formatter(mtick.FuncFormatter(_format_k))
    ax1.set_title(
        f"Your Estimate vs. {city} Market",
        loc="left",
        fontsize=10.8,
        fontweight="bold",
        color="#0f172a",
        pad=10,
    )
    ax1.set_xlabel("Sale Price", fontsize=9, color="#334155")
    ax1.set_ylabel("Properties", fontsize=9, color="#334155")
    ax1.legend(
        loc="upper right",
        frameon=True,
        facecolor="white",
        edgecolor="#e2e8f0",
        fontsize=7.8,
    )

    # Panel 2: Test split Actual vs. Predicted
    _style_axis(ax2)
    actual = test_results["Actual"]
    predicted = test_results["Predicted"]
    ax2.scatter(
        actual,
        predicted,
        color="#64748b",
        alpha=0.52,
        s=22,
        edgecolors="white",
        linewidth=0.35,
        label="Test properties (n=901)",
        zorder=3,
    )
    lo = min(0.0, float(actual.min()), float(predicted.min()))
    hi = max(float(actual.max()), float(predicted.max()), predicted_price) * 1.04
    ax2.plot(
        [lo, hi],
        [lo, hi],
        color="#1e3a8a",
        linewidth=1.9,
        linestyle="--",
        label=f"Ideal fit (R² = {r2:.3f})",
        zorder=4,
    )
    ax2.axhline(
        predicted_price,
        color="#dc2626",
        linewidth=1.4,
        linestyle=":",
        label=f"Estimate ({_format_k(predicted_price)})",
        zorder=5,
    )
    ax2.set_xlim(lo, hi)
    ax2.set_ylim(lo, hi)
    ax2.xaxis.set_major_formatter(mtick.FuncFormatter(_format_k))
    ax2.yaxis.set_major_formatter(mtick.FuncFormatter(_format_k))
    ax2.set_title(
        "Model Accuracy (Actual vs. Predicted)",
        loc="left",
        fontsize=10.8,
        fontweight="bold",
        color="#0f172a",
        pad=10,
    )
    ax2.set_xlabel("Actual Sale Price", fontsize=9, color="#334155")
    ax2.set_ylabel("Predicted Price", fontsize=9, color="#334155")
    ax2.legend(
        loc="upper left",
        frameon=True,
        facecolor="white",
        edgecolor="#e2e8f0",
        fontsize=7.8,
    )

    fig.tight_layout(w_pad=2.2)
    return fig


def build_feature_impact_plot(coef_df: pd.DataFrame) -> plt.Figure:
    fig, ax = plt.subplots(figsize=(9.2, 4.35), dpi=150)
    fig.patch.set_facecolor("white")
    _style_axis(ax)

    vals = coef_df["ImpactPerSD"].to_numpy()
    colors = ["#1e3a8a" if v >= 0 else "#dc2626" for v in vals]
    bars = ax.barh(
        coef_df["Feature"],
        vals,
        color=colors,
        alpha=0.88,
        height=0.64,
        zorder=3,
    )
    ax.axvline(0, color="#475569", linewidth=1.0, zorder=4)

    span = max(abs(vals.min()), abs(vals.max()))
    ax.set_xlim(min(0.0, vals.min()) - span * 0.22, max(0.0, vals.max()) + span * 0.24)
    for bar, v in zip(bars, vals):
        pad = span * 0.025
        ha = "left" if v >= 0 else "right"
        x_pos = v + pad if v >= 0 else v - pad
        ax.text(
            x_pos,
            bar.get_y() + bar.get_height() / 2,
            f"{'+' if v >= 0 else '-'}{_format_k(abs(v))}",
            va="center",
            ha=ha,
            fontsize=8.2,
            color="#1e293b",
            fontweight="bold",
        )

    ax.xaxis.set_major_formatter(mtick.FuncFormatter(_format_k))
    ax.set_title(
        "Standardized Numeric Feature Impact (Price Effect per 1 SD)",
        loc="left",
        fontsize=11.0,
        fontweight="bold",
        color="#0f172a",
        pad=10,
    )
    ax.set_xlabel("Price Effect per Standard Deviation", fontsize=9.2, color="#334155")
    ax.grid(True, axis="x", linestyle="--", linewidth=0.6, color="#e2e8f0", zorder=0)
    ax.grid(False, axis="y")
    fig.tight_layout()
    return fig


def build_residuals_plot(test_results: pd.DataFrame) -> plt.Figure:
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(9.4, 4.25), dpi=150)
    fig.patch.set_facecolor("white")

    _style_axis(ax1)
    ax1.axhline(0, color="#1e3a8a", linestyle="--", linewidth=1.6, zorder=2)
    ax1.scatter(
        test_results["Predicted"],
        test_results["Residual"],
        color="#64748b",
        alpha=0.52,
        s=22,
        edgecolors="white",
        linewidth=0.35,
        zorder=3,
    )
    ax1.xaxis.set_major_formatter(mtick.FuncFormatter(_format_k))
    ax1.yaxis.set_major_formatter(mtick.FuncFormatter(_format_k))
    ax1.set_title(
        "Residuals vs. Predicted",
        loc="left",
        fontsize=10.6,
        fontweight="bold",
        color="#0f172a",
        pad=10,
    )
    ax1.set_xlabel("Predicted Price", fontsize=9, color="#334155")
    ax1.set_ylabel("Residual (Actual - Predicted)", fontsize=9, color="#334155")

    _style_axis(ax2)
    residuals = test_results["Residual"]
    ax2.hist(
        residuals,
        bins=28,
        color="#94a3b8",
        alpha=0.84,
        edgecolor="white",
        linewidth=0.6,
        zorder=3,
    )
    ax2.axvline(
        0,
        color="#1e3a8a",
        linestyle="--",
        linewidth=1.6,
        label=f"Mean: {_format_k(float(residuals.mean()))}",
        zorder=4,
    )
    ax2.xaxis.set_major_formatter(mtick.FuncFormatter(_format_k))
    ax2.set_title(
        "Residual Distribution",
        loc="left",
        fontsize=10.6,
        fontweight="bold",
        color="#0f172a",
        pad=10,
    )
    ax2.set_xlabel("Residual", fontsize=9, color="#334155")
    ax2.set_ylabel("Count", fontsize=9, color="#334155")
    ax2.legend(
        loc="upper right",
        frameon=True,
        facecolor="white",
        edgecolor="#e2e8f0",
        fontsize=8.2,
    )

    fig.tight_layout(w_pad=2.2)
    return fig


def build_city_medians_plot(df: pd.DataFrame, selected_city: str) -> plt.Figure:
    city_stats = (
        df.groupby("city")["price"]
        .agg(["median", "count"])
        .query("count >= 25")
        .sort_values("median", ascending=True)
        .tail(14)
    )
    if selected_city not in city_stats.index and selected_city in df["city"].values:
        sel_median = float(df.loc[df["city"] == selected_city, "price"].median())
        city_stats.loc[selected_city] = [
            sel_median,
            int((df["city"] == selected_city).sum()),
        ]
        city_stats = city_stats.sort_values("median", ascending=True)

    fig, ax = plt.subplots(figsize=(9.2, 4.45), dpi=150)
    fig.patch.set_facecolor("white")
    _style_axis(ax)

    medians = city_stats["median"].to_numpy()
    colors = [
        "#dc2626" if city == selected_city else "#64748b"
        for city in city_stats.index
    ]
    bars = ax.barh(
        city_stats.index,
        medians,
        color=colors,
        alpha=0.88,
        height=0.66,
        zorder=3,
    )
    max_m = float(medians.max())
    ax.set_xlim(0, max_m * 1.16)
    for bar, v in zip(bars, medians):
        ax.text(
            v + max_m * 0.015,
            bar.get_y() + bar.get_height() / 2,
            _format_k(float(v)),
            va="center",
            ha="left",
            fontsize=8.0,
            color="#1e293b",
        )

    ax.xaxis.set_major_formatter(mtick.FuncFormatter(_format_k))
    ax.set_title(
        "Median Sale Price by City (25+ Sales, Selected Highlighted)",
        loc="left",
        fontsize=10.8,
        fontweight="bold",
        color="#0f172a",
        pad=10,
    )
    ax.set_xlabel("Median Sale Price", fontsize=9.2, color="#334155")
    ax.grid(True, axis="x", linestyle="--", linewidth=0.6, color="#e2e8f0", zorder=0)
    ax.grid(False, axis="y")
    fig.tight_layout()
    return fig


def main() -> None:
    st.set_page_config(
        page_title="House Price Predictor - Multiple Linear Regression",
        layout="wide",
    )

    st.title("House Price Predictor")
    st.caption(
        "Multiple Linear Regression valuation tool trained on King County, WA residential sales."
    )

    raw_df, df, clean_summary = load_and_clean_data(DATA_PATH)
    model, metrics, test_results, coef_df = train_model(df)

    kpi_placeholder = st.container()

    cities = sorted(df["city"].unique().tolist())
    default_city_idx = cities.index("Seattle") if "Seattle" in cities else 0

    left_col, right_col = st.columns([1.08, 1.92], gap="large")

    with left_col:
        with st.container(border=True):
            st.markdown("**Location**")
            loc1, loc2 = st.columns(2)
            with loc1:
                city = st.selectbox("City", cities, index=default_city_idx)
            zip_options = (
                df.loc[df["city"] == city, "statezip"]
                .value_counts()
                .index.tolist()
            )
            with loc2:
                statezip = st.selectbox("ZIP Code", zip_options, index=0)

            st.divider()
            st.markdown("**Size and Layout**")
            sz1, sz2 = st.columns(2)
            with sz1:
                sqft_living = st.number_input(
                    "Living Area (sqft)",
                    min_value=300,
                    max_value=15000,
                    value=2000,
                    step=50,
                )
            with sz2:
                sqft_lot = st.number_input(
                    "Lot Size (sqft)",
                    min_value=500,
                    max_value=500000,
                    value=7500,
                    step=250,
                )

            rm1, rm2, rm3 = st.columns(3)
            with rm1:
                bedrooms = st.number_input(
                    "Bedrooms", min_value=1, max_value=10, value=3, step=1
                )
            with rm2:
                bathrooms = st.number_input(
                    "Bathrooms",
                    min_value=0.5,
                    max_value=8.0,
                    value=2.5,
                    step=0.25,
                    format="%.2f",
                )
            with rm3:
                floors = st.selectbox(
                    "Floors", [1.0, 1.5, 2.0, 2.5, 3.0, 3.5], index=2
                )

            bs1, bs2 = st.columns(2)
            with bs1:
                sqft_basement = st.number_input(
                    "Basement (sqft)",
                    min_value=0,
                    max_value=int(sqft_living),
                    value=0,
                    step=50,
                )
            with bs2:
                yr_built = st.number_input(
                    "Year Built", min_value=1900, max_value=2014, value=1990, step=1
                )

            st.divider()
            st.markdown("**Condition and Features**")
            cf1, cf2 = st.columns(2)
            with cf1:
                cond_sel = st.segmented_control(
                    "Condition (1-5)",
                    options=[1, 2, 3, 4, 5],
                    default=3,
                )
                condition = int(cond_sel) if cond_sel is not None else 3
            with cf2:
                view_sel = st.segmented_control(
                    "View Rating (0-4)",
                    options=[0, 1, 2, 3, 4],
                    default=0,
                )
                view = int(view_sel) if view_sel is not None else 0

            tg1, tg2 = st.columns(2)
            with tg1:
                waterfront = st.toggle("Waterfront", value=False)
            with tg2:
                is_renovated = st.toggle("Renovated", value=False)

    input_row = pd.DataFrame(
        [
            {
                "bedrooms": float(bedrooms),
                "bathrooms": float(bathrooms),
                "sqft_living": int(sqft_living),
                "sqft_lot": int(sqft_lot),
                "floors": float(floors),
                "waterfront": int(waterfront),
                "view": int(view),
                "condition": int(condition),
                "sqft_basement": int(sqft_basement),
                "yr_built": int(yr_built),
                "is_renovated": int(is_renovated),
                "statezip": statezip,
            }
        ]
    )

    raw_prediction = float(model.predict(input_row)[0])
    predicted_price = max(0.0, raw_prediction)
    price_per_sqft = predicted_price / max(1, sqft_living)
    city_median = float(df.loc[df["city"] == city, "price"].median())
    low_est = max(0.0, predicted_price - metrics["mae"])
    high_est = predicted_price + metrics["mae"]

    with kpi_placeholder:
        k1, k2, k3, k4 = st.columns(4)
        k1.metric(
            "Estimated Price",
            f"${predicted_price:,.0f}",
            delta=f"{predicted_price - city_median:+,.0f} vs. {city} median",
            delta_color="off",
            border=True,
        )
        k2.metric(
            "Price per sqft",
            f"${price_per_sqft:,.0f}",
            delta=f"{city} median: ${city_median:,.0f}",
            delta_color="off",
            border=True,
        )
        k3.metric(
            "Estimated Range (+/- MAE)",
            f"{_format_k(low_est)} - {_format_k(high_est)}",
            delta=f"MAE: ${metrics['mae']:,.0f}",
            delta_color="off",
            border=True,
        )
        k4.metric(
            "Model Fit (R²)",
            f"{metrics['r2']:.4f}",
            delta=f"RMSE: ${metrics['rmse']:,.0f}",
            delta_color="off",
            border=True,
        )
        if raw_prediction < 0:
            st.caption(
                "Note: Linear model returned a negative value for this extreme combination; displayed as $0."
            )

    with right_col:
        with st.container(border=True):
            tab_ov, tab_coef, tab_res, tab_city = st.tabs(
                [
                    "Valuation Overview",
                    "Feature Impact",
                    "Residuals",
                    "City Medians",
                ]
            )
            with tab_ov:
                fig_ov = build_overview_plot(
                    df=df,
                    test_results=test_results,
                    city=city,
                    predicted_price=predicted_price,
                    mae=metrics["mae"],
                    r2=metrics["r2"],
                )
                st.pyplot(fig_ov)
                plt.close(fig_ov)
                st.caption(
                    f"Red marker shows your property estimate against historical {city} sales "
                    f"and the 901-property held-out test set."
                )

            with tab_coef:
                fig_coef = build_feature_impact_plot(coef_df)
                st.pyplot(fig_coef)
                plt.close(fig_coef)
                st.caption(
                    "Standardized OLS coefficients for numeric features (holding location and other features constant)."
                )

            with tab_res:
                fig_res = build_residuals_plot(test_results)
                st.pyplot(fig_res)
                plt.close(fig_res)
                st.caption(
                    "Errors on the 20% test split (Actual minus Predicted)."
                )

            with tab_city:
                fig_city = build_city_medians_plot(df, city)
                st.pyplot(fig_city)
                plt.close(fig_city)
                st.caption(
                    "Top cities with at least 25 cleaned sales. Selected city is highlighted."
                )

    st.divider()

    bot_comp, bot_eda, bot_test, bot_model = st.tabs(
        [
            "Comparable Sales",
            "Dataset and EDA",
            f"Test Predictions ({metrics['test_size']:,})",
            "Model Summary",
        ]
    )

    with bot_comp:
        st.caption(
            f"Closest 5 historical sales in {city} by living area, bedrooms, and bathrooms."
        )
        comp_df = _find_comparables(df, city, sqft_living, bedrooms, bathrooms, limit=5)
        st.dataframe(comp_df, hide_index=True, width="stretch")

    with bot_eda:
        e1, e2, e3, e4 = st.columns(4)
        e1.metric("Raw Rows", f"{clean_summary['raw_rows']:,}", border=True)
        e2.metric("Cleaned Rows", f"{clean_summary['clean_rows']:,}", border=True)
        e3.metric(
            "Cities / ZIP Codes",
            f"{df['city'].nunique()} / {df['statezip'].nunique()}",
            border=True,
        )
        e4.metric("Median Sale Price", f"${df['price'].median():,.0f}", border=True)
        st.caption(
            f"Removed {clean_summary['removed_rows']} rows before training: "
            f"{clean_summary['zero_price']} with price <= 0, "
            f"{clean_summary['zero_rooms']} with 0 bedrooms/bathrooms, and "
            f"{clean_summary['above_p99']} above the 99th percentile (${clean_summary['p99_threshold']:,.0f})."
        )

        eda_cols = [
            "price",
            "bedrooms",
            "bathrooms",
            "sqft_living",
            "sqft_lot",
            "yr_built",
            "city",
            "statezip",
        ]
        c1, c2 = st.columns([1.15, 0.85], gap="medium")
        with c1:
            st.write("Dataset Preview")
            show_more = st.checkbox("Show first 50 rows", value=False)
            st.dataframe(
                df[eda_cols].head(50 if show_more else 10),
                hide_index=True,
                width="stretch",
            )
        with c2:
            st.write("Summary Statistics")
            stats_cols = [
                "price",
                "bedrooms",
                "bathrooms",
                "sqft_living",
                "sqft_lot",
                "yr_built",
            ]
            st.dataframe(df[stats_cols].describe().round(1), width="stretch")

    with bot_test:
        st.dataframe(test_results, hide_index=True, width="stretch", height=320)

    with bot_model:
        ms1, ms2, ms3, ms4 = st.columns(4)
        ms1.metric("R²", f"{metrics['r2']:.4f}", border=True)
        ms2.metric("Adjusted R²", f"{metrics['adj_r2']:.4f}", border=True)
        ms3.metric("MAE", f"${metrics['mae']:,.0f}", border=True)
        ms4.metric("RMSE", f"${metrics['rmse']:,.0f}", border=True)
        st.caption(
            f"80/20 split (random_state=42): {metrics['train_size']:,} train, {metrics['test_size']:,} test | "
            f"11 standardized numeric features + one-hot statezip ({metrics['num_encoded_features']} encoded features). "
            f"Omitted sqft_above to avoid exact multicollinearity with sqft_living and sqft_basement."
        )
        coef_table = coef_df.sort_values("ImpactPerSD", key=lambda s: s.abs(), ascending=False).copy()
        coef_table["Impact per 1 SD"] = coef_table["ImpactPerSD"].map(lambda v: f"${v:+,.0f}")
        st.dataframe(coef_table[["Feature", "Impact per 1 SD"]], hide_index=True, width="stretch")


if __name__ == "__main__":
    main()
