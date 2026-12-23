from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import streamlit as st
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler

DATA_PATH = Path(__file__).parent / "advertising.csv"
FEATURES = ["TV", "Radio", "Newspaper"]
TARGET = "Sales"

# Calm editorial palette (matches workspace anti-AI-slop rules)
INK = "#18181B"
MUTED = "#64748B"
BORDER = "#E4E4E7"
SURFACE = "#FAFAFA"
ACCENT_TV = "#18181B"
ACCENT_RADIO = "#0F766E"
ACCENT_NEWS = "#94A3B8"
STATE_GOOD = "#15803D"
STATE_WARN = "#B45309"
STATE_BAD = "#B91C1C"

CHANNEL_COLORS = {
    "TV": ACCENT_TV,
    "Radio": ACCENT_RADIO,
    "Newspaper": "#6B7280",
}

st.set_page_config(
    page_title="Advertising Sales Model",
    layout="wide",
    initial_sidebar_state="collapsed",
)

# Minimal CSS: flat hairline surfaces, tabular numerals, zero glow/gradients/blur
st.markdown(
    f"""
    <style>
      .stApp {{
        background-color: #FFFFFF;
        color: {INK};
      }}
      .block-container {{
        max-width: 1240px;
        padding-top: 2rem;
        padding-bottom: 3rem;
      }}
      header[data-testid="stHeader"] {{
        background-color: #FFFFFF;
      }}
      h1, h2, h3 {{
        letter-spacing: -0.025em;
        color: {INK};
      }}
      .page-title {{
        font-size: 1.85rem;
        font-weight: 600;
        line-height: 1.15;
        margin: 0;
        color: {INK};
      }}
      .page-subtitle {{
        font-size: 0.92rem;
        color: {MUTED};
        margin: 0.35rem 0 0 0;
      }}
      .kpi-strip {{
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        border-top: 1px solid {BORDER};
        border-bottom: 1px solid {BORDER};
        margin: 1.35rem 0 1.5rem 0;
      }}
      .kpi-cell {{
        padding: 1rem 1.25rem;
        border-right: 1px solid {BORDER};
      }}
      .kpi-cell:first-child {{
        padding-left: 0;
      }}
      .kpi-cell:last-child {{
        border-right: none;
        padding-right: 0;
      }}
      .kpi-label {{
        font-size: 0.78rem;
        font-weight: 500;
        color: {MUTED};
        margin-bottom: 0.35rem;
      }}
      .kpi-value {{
        font-size: 1.7rem;
        font-weight: 600;
        line-height: 1.1;
        color: {INK};
        font-variant-numeric: tabular-nums;
      }}
      .kpi-note {{
        font-size: 0.78rem;
        color: {MUTED};
        margin-top: 0.3rem;
        font-variant-numeric: tabular-nums;
      }}
      .status-line {{
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        padding: 0.45rem 0;
        border-bottom: 1px solid {BORDER};
        font-size: 0.84rem;
        font-variant-numeric: tabular-nums;
      }}
      .status-line:last-child {{
        border-bottom: none;
      }}
      .tag-good {{ color: {STATE_GOOD}; font-weight: 600; }}
      .tag-warn {{ color: {STATE_WARN}; font-weight: 600; }}
      .tag-bad {{ color: {STATE_BAD}; font-weight: 600; }}
      .section-rule {{
        border-top: 1px solid {BORDER};
        margin: 1rem 0 0.75rem 0;
      }}
      .section-heading {{
        font-size: 0.92rem;
        font-weight: 600;
        color: {INK};
        margin: 0 0 0.15rem 0;
      }}
      .section-caption {{
        font-size: 0.8rem;
        color: {MUTED};
        margin: 0 0 0.75rem 0;
      }}
      div[data-testid="stTabs"] button {{
        font-size: 0.86rem;
        font-weight: 500;
      }}
      @media (max-width: 900px) {{
        .kpi-strip {{
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }}
        .kpi-cell:nth-child(2) {{
          border-right: none;
        }}
        .kpi-cell {{
          padding: 0.85rem 0.75rem;
        }}
      }}
    </style>
    """,
    unsafe_allow_html=True,
)


def style_axes(ax: plt.Axes) -> None:
    """Apply clean publication-grade Matplotlib styling."""
    ax.set_facecolor("#FFFFFF")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color(BORDER)
    ax.spines["bottom"].set_color(BORDER)
    ax.tick_params(colors=MUTED, labelsize=8.5, length=3)
    ax.yaxis.grid(True, color="#F1F5F9", linewidth=0.9)
    ax.xaxis.grid(False)
    ax.set_axisbelow(True)


@st.cache_data
def load_data(path: Path) -> pd.DataFrame:
    df = pd.read_csv(path)
    if "Unnamed: 0" in df.columns:
        df = df.drop(columns=["Unnamed: 0"])
    return df[FEATURES + [TARGET]].copy()


@st.cache_resource
def fit_models(df: pd.DataFrame) -> tuple[dict[int, dict], pd.DataFrame, pd.DataFrame, pd.Series, pd.Series]:
    X = df[FEATURES]
    y = df[TARGET]
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    artifacts: dict[int, dict] = {}
    for deg in (1, 2, 3, 4):
        pipe = Pipeline(
            [
                ("poly", PolynomialFeatures(degree=deg, include_bias=False)),
                ("scale", StandardScaler()),
                ("lr", LinearRegression()),
            ]
        )
        pipe.fit(X_train, y_train)
        pred_train = pipe.predict(X_train)
        pred_test = pipe.predict(X_test)
        cv_r2 = float(cross_val_score(pipe, X, y, cv=5, scoring="r2").mean())
        poly_step = pipe.named_steps["poly"]
        lr_step = pipe.named_steps["lr"]
        term_names = list(poly_step.get_feature_names_out(FEATURES))
        coefs = pd.DataFrame(
            {"Term": term_names, "Std_Coef": lr_step.coef_}
        ).assign(Abs_Coef=lambda d: d["Std_Coef"].abs()).sort_values("Abs_Coef", ascending=False)

        artifacts[deg] = {
            "degree": deg,
            "pipeline": pipe,
            "n_features": len(term_names),
            "train_r2": float(r2_score(y_train, pred_train)),
            "test_r2": float(r2_score(y_test, pred_test)),
            "cv_r2": cv_r2,
            "mae": float(mean_absolute_error(y_test, pred_test)),
            "rmse": float(np.sqrt(mean_squared_error(y_test, pred_test))),
            "pred_test": pred_test,
            "coefs": coefs.drop(columns=["Abs_Coef"]).reset_index(drop=True),
        }

    return artifacts, X_train, X_test, y_train, y_test


def predict_sales(pipeline: Pipeline, tv: float, radio: float, newspaper: float) -> float:
    sample = pd.DataFrame([[tv, radio, newspaper]], columns=FEATURES)
    return float(pipeline.predict(sample)[0])


def marginal_return(
    pipeline: Pipeline, channel: str, values: dict[str, float], step: float = 1.0
) -> float:
    """Estimate ΔSales per +$1K spend in a single channel at the current budget."""
    low = values.copy()
    high = values.copy()
    high[channel] = high[channel] + step
    return (
        predict_sales(pipeline, high["TV"], high["Radio"], high["Newspaper"])
        - predict_sales(pipeline, low["TV"], low["Radio"], low["Newspaper"])
    ) / step


def classify_marginal(m_val: float, peak_val: float) -> tuple[str, str]:
    if m_val <= 0.005:
        return "Flat / overspend", "tag-bad"
    if peak_val > 0 and m_val < 0.55 * peak_val:
        return "Diminishing", "tag-warn"
    return "Strong return", "tag-good"


def channel_peak_slope(
    pipeline: Pipeline, channel: str, values: dict[str, float], bounds: tuple[float, float]
) -> float:
    grid = np.linspace(bounds[0], bounds[1], 60)
    rows = pd.DataFrame(
        [
            {
                "TV": grid[i] if channel == "TV" else values["TV"],
                "Radio": grid[i] if channel == "Radio" else values["Radio"],
                "Newspaper": grid[i] if channel == "Newspaper" else values["Newspaper"],
            }
            for i in range(len(grid))
        ]
    )
    preds = pipeline.predict(rows)
    slopes = np.gradient(preds, grid)
    return float(np.max(slopes))


def optimize_allocation(
    pipeline: Pipeline,
    total_budget: float,
    bounds: dict[str, tuple[float, float]],
) -> tuple[dict[str, float], float]:
    """Grid + coordinate search maximizing predicted sales for a fixed total budget."""
    tv_lo, tv_hi = bounds["TV"]
    ra_lo, ra_hi = bounds["Radio"]
    nw_lo, nw_hi = bounds["Newspaper"]

    # Respect observed dataset bounds so predictions never extrapolate wildly
    min_sum = tv_lo + ra_lo + nw_lo
    max_sum = tv_hi + ra_hi + nw_hi
    target = float(np.clip(total_budget, min_sum, max_sum))

    tv_grid = np.linspace(tv_lo, min(tv_hi, target), 45)
    ra_grid = np.linspace(ra_lo, min(ra_hi, target), 45)

    candidates = []
    for tv in tv_grid:
        rem_after_tv = target - tv
        if rem_after_tv < ra_lo + nw_lo:
            continue
        for ra in ra_grid:
            nw = rem_after_tv - ra
            if nw_lo <= nw <= nw_hi:
                candidates.append((tv, ra, nw))

    if not candidates:
        fallback = {"TV": tv_lo, "Radio": ra_lo, "Newspaper": nw_lo}
        return fallback, predict_sales(pipeline, tv_lo, ra_lo, nw_lo)

    cand_df = pd.DataFrame(candidates, columns=FEATURES)
    preds = pipeline.predict(cand_df)
    best_idx = int(np.argmax(preds))
    best_row = cand_df.iloc[best_idx]
    alloc = {
        "TV": float(best_row["TV"]),
        "Radio": float(best_row["Radio"]),
        "Newspaper": float(best_row["Newspaper"]),
    }
    return alloc, float(preds[best_idx])


def main() -> None:
    df = load_data(DATA_PATH)
    artifacts, X_train, X_test, y_train, y_test = fit_models(df)

    bounds = {
        col: (float(df[col].min()), float(df[col].max())) for col in FEATURES
    }
    medians = {col: float(df[col].median()) for col in FEATURES}

    # Initialize session state and apply any queued allocation BEFORE sliders instantiate
    if "tv_budget" not in st.session_state:
        st.session_state.tv_budget = round(medians["TV"], 1)
    if "radio_budget" not in st.session_state:
        st.session_state.radio_budget = round(medians["Radio"], 1)
    if "news_budget" not in st.session_state:
        st.session_state.news_budget = round(medians["Newspaper"], 1)
    if "poly_degree" not in st.session_state:
        st.session_state.poly_degree = 2

    if "pending_alloc" in st.session_state:
        pending = st.session_state.pop("pending_alloc")
        st.session_state.tv_budget = round(float(pending["TV"]), 1)
        st.session_state.radio_budget = round(float(pending["Radio"]), 1)
        st.session_state.news_budget = round(float(pending["Newspaper"]), 1)

    # Header
    st.markdown(
        """
        <div>
          <h1 class="page-title">Advertising Sales Model</h1>
          <p class="page-subtitle">
            Polynomial regression trained on 200 campaign records (TV, Radio, Newspaper budgets in $K; Sales in thousands of units).
          </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    # Main asymmetric layout: compact budget control column + analytical stage
    left_col, right_col = st.columns([1.0, 2.25], gap="large")

    with left_col:
        st.markdown('<p class="section-heading">Budget Inputs ($K)</p>', unsafe_allow_html=True)
        st.markdown(
            '<p class="section-caption">Adjust spend per channel to inspect sales lift and marginal return.</p>',
            unsafe_allow_html=True,
        )

        # Quick scenario presets
        p1, p2, p3 = st.columns(3)
        if p1.button("Median", width="stretch"):
            st.session_state.tv_budget = round(medians["TV"], 1)
            st.session_state.radio_budget = round(medians["Radio"], 1)
            st.session_state.news_budget = round(medians["Newspaper"], 1)
        if p2.button("TV Heavy", width="stretch"):
            st.session_state.tv_budget = 275.0
            st.session_state.radio_budget = 12.0
            st.session_state.news_budget = 25.0
        if p3.button("Balanced", width="stretch"):
            st.session_state.tv_budget = 150.0
            st.session_state.radio_budget = 38.0
            st.session_state.news_budget = 10.0

        tv = st.slider(
            "TV budget ($K)",
            min_value=float(bounds["TV"][0]),
            max_value=float(bounds["TV"][1]),
            step=1.0,
            key="tv_budget",
        )
        radio = st.slider(
            "Radio budget ($K)",
            min_value=float(bounds["Radio"][0]),
            max_value=float(bounds["Radio"][1]),
            step=0.5,
            key="radio_budget",
        )
        newspaper = st.slider(
            "Newspaper budget ($K)",
            min_value=float(bounds["Newspaper"][0]),
            max_value=float(bounds["Newspaper"][1]),
            step=0.5,
            key="news_budget",
        )

        st.markdown('<div class="section-rule"></div>', unsafe_allow_html=True)
        degree = st.selectbox(
            "Polynomial degree",
            options=[1, 2, 3, 4],
            format_func=lambda d: {
                1: "Degree 1 (Linear baseline)",
                2: "Degree 2 (Quadratic, recommended)",
                3: "Degree 3 (Cubic)",
                4: "Degree 4 (Quartic, overfits test)",
            }[d],
            key="poly_degree",
        )

        active_model = artifacts[degree]
        linear_model = artifacts[1]
        pipe: Pipeline = active_model["pipeline"]
        lin_pipe: Pipeline = linear_model["pipeline"]

        current = {"TV": tv, "Radio": radio, "Newspaper": newspaper}
        total_spend = tv + radio + newspaper
        pred_val = predict_sales(pipe, tv, radio, newspaper)
        lin_pred = predict_sales(lin_pipe, tv, radio, newspaper)
        roi_per_k = pred_val / total_spend if total_spend > 0 else 0.0

        # Marginal returns per channel
        st.markdown('<div class="section-rule"></div>', unsafe_allow_html=True)
        st.markdown('<p class="section-heading">Marginal Return (+1 $K spend)</p>', unsafe_allow_html=True)
        status_rows_html = []
        for ch in FEATURES:
            m_val = marginal_return(pipe, ch, current, step=1.0)
            peak_val = channel_peak_slope(pipe, ch, current, bounds[ch])
            label, cls = classify_marginal(m_val, peak_val)
            status_rows_html.append(
                f'<div class="status-line">'
                f'<span>{ch}</span>'
                f'<span>{m_val:+.3f}k &nbsp;<span class="{cls}">{label}</span></span>'
                f'</div>'
            )
        st.markdown("".join(status_rows_html), unsafe_allow_html=True)

        # Optimizer readout & one-click apply
        opt_alloc, opt_sales = optimize_allocation(pipe, total_spend, bounds)
        lift = opt_sales - pred_val
        st.markdown('<div class="section-rule"></div>', unsafe_allow_html=True)
        st.markdown('<p class="section-heading">Same-Budget Reallocation</p>', unsafe_allow_html=True)
        if lift > 0.05:
            st.caption(
                f"Reallocating ${total_spend:,.1f}K to TV ${opt_alloc['TV']:.0f}K, "
                f"Radio ${opt_alloc['Radio']:.0f}K, Newspaper ${opt_alloc['Newspaper']:.0f}K "
                f"raises predicted sales by +{lift:.2f}k units."
            )
            if st.button("Apply optimized mix", width="stretch"):
                st.session_state.pending_alloc = opt_alloc
                st.rerun()
        else:
            st.caption("Current allocation is already near optimal for this total budget.")

    with right_col:
        # Flat hairline KPI strip (pure typography, zero card clutter)
        r2_diff = active_model["test_r2"] - linear_model["test_r2"]
        r2_note = (
            "Baseline linear model"
            if degree == 1
            else f"{r2_diff:+.4f} vs linear baseline"
        )
        lin_diff = pred_val - lin_pred
        pred_range_lo = max(0.0, pred_val - active_model["rmse"])
        pred_range_hi = pred_val + active_model["rmse"]

        st.markdown(
            f"""
            <div class="kpi-strip">
              <div class="kpi-cell">
                <div class="kpi-label">Predicted Sales</div>
                <div class="kpi-value">{pred_val:.2f}k</div>
                <div class="kpi-note">Range {pred_range_lo:.1f}–{pred_range_hi:.1f}k (±RMSE)</div>
              </div>
              <div class="kpi-cell">
                <div class="kpi-label">Total Ad Spend</div>
                <div class="kpi-value">${total_spend:,.1f}K</div>
                <div class="kpi-note">TV {(tv/total_spend*100 if total_spend > 0 else 0):.0f}%, Radio {(radio/total_spend*100 if total_spend > 0 else 0):.0f}%, News {(newspaper/total_spend*100 if total_spend > 0 else 0):.0f}%</div>
              </div>
              <div class="kpi-cell">
                <div class="kpi-label">Sales per $1K</div>
                <div class="kpi-value">{roi_per_k:.3f}k</div>
                <div class="kpi-note">{lin_diff:+.2f}k vs linear estimate</div>
              </div>
              <div class="kpi-cell">
                <div class="kpi-label">Test R² (deg {degree})</div>
                <div class="kpi-value">{active_model["test_r2"]:.4f}</div>
                <div class="kpi-note">{r2_note}</div>
              </div>
            </div>
            """,
            unsafe_allow_html=True,
        )

        tab_curves, tab_alloc, tab_compare, tab_data = st.tabs(
            ["Diminishing Returns", "Budget Allocator", "Model Comparison", "Dataset & Terms"]
        )

        # TAB 1: Response Curves & Marginal Return
        with tab_curves:
            focus_ch = st.radio(
                "Inspect marginal return curve for",
                options=FEATURES,
                horizontal=True,
            )

            fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.2, 4.1), dpi=140)
            fig.patch.set_facecolor("#FFFFFF")

            # Left: Predicted sales vs spend for focus channel (Polynomial vs Linear)
            grid = np.linspace(bounds[focus_ch][0], bounds[focus_ch][1], 120)
            curve_df = pd.DataFrame(
                [
                    {
                        "TV": x if focus_ch == "TV" else tv,
                        "Radio": x if focus_ch == "Radio" else radio,
                        "Newspaper": x if focus_ch == "Newspaper" else newspaper,
                    }
                    for x in grid
                ]
            )
            y_poly = pipe.predict(curve_df)
            y_lin = lin_pipe.predict(curve_df)

            ax1.plot(grid, y_lin, color=MUTED, linestyle="--", linewidth=1.35, label="Linear (deg 1)")
            ax1.plot(grid, y_poly, color=INK, linewidth=2.1, label=f"Polynomial (deg {degree})")
            ax1.scatter(
                [current[focus_ch]],
                [pred_val],
                color=ACCENT_RADIO,
                s=52,
                zorder=5,
                edgecolor="#FFFFFF",
                linewidth=1.4,
                label="Current budget",
            )
            ax1.set_title(f"Sales response to {focus_ch} spend", fontsize=10, fontweight="bold", loc="left", pad=10, color=INK)
            ax1.set_xlabel(f"{focus_ch} budget ($K)", fontsize=8.8, color=MUTED)
            ax1.set_ylabel("Predicted Sales (k units)", fontsize=8.8, color=MUTED)
            ax1.legend(frameon=False, fontsize=8, loc="best")
            style_axes(ax1)

            # Right: Marginal return (dSales / dSpend) highlighting diminishing returns zone
            slopes = np.gradient(y_poly, grid)
            peak_s = float(np.max(slopes))
            threshold = 0.55 * peak_s if peak_s > 0 else 0.0

            ax2.axhline(0, color=STATE_BAD, linewidth=0.9, linestyle=":")
            if peak_s > 0:
                ax2.axhspan(min(float(slopes.min()), 0.0) - 0.01, threshold, color=STATE_WARN, alpha=0.07)
                ax2.axhline(threshold, color=STATE_WARN, linewidth=1.0, linestyle="--", label="Diminishing threshold (55% peak)")
            ax2.plot(grid, slopes, color=INK, linewidth=2.0)

            curr_m = float(np.interp(current[focus_ch], grid, slopes))
            dot_color = (
                STATE_BAD
                if curr_m <= 0.005
                else STATE_WARN
                if peak_s > 0 and curr_m < threshold
                else STATE_GOOD
            )
            ax2.scatter(
                [current[focus_ch]],
                [curr_m],
                color=dot_color,
                s=52,
                zorder=5,
                edgecolor="#FFFFFF",
                linewidth=1.4,
            )
            ax2.set_title(f"Marginal return per +$1K ({focus_ch})", fontsize=10, fontweight="bold", loc="left", pad=10, color=INK)
            ax2.set_xlabel(f"{focus_ch} budget ($K)", fontsize=8.8, color=MUTED)
            ax2.set_ylabel("Δ Sales (k units / $1K)", fontsize=8.8, color=MUTED)
            if peak_s > 0:
                ax2.legend(frameon=False, fontsize=7.8, loc="best")
            style_axes(ax2)

            fig.tight_layout(pad=1.6)
            st.pyplot(fig, clear_figure=True)

            # Secondary compact comparison across all 3 channels (normalized spend %)
            fig_all, ax_all = plt.subplots(figsize=(10.2, 2.7), dpi=140)
            fig_all.patch.set_facecolor("#FFFFFF")
            pct_grid = np.linspace(0, 100, 100)
            for ch in FEATURES:
                lo, hi = bounds[ch]
                x_vals = lo + (pct_grid / 100.0) * (hi - lo)
                df_ch = pd.DataFrame(
                    [
                        {
                            "TV": xv if ch == "TV" else tv,
                            "Radio": xv if ch == "Radio" else radio,
                            "Newspaper": xv if ch == "Newspaper" else newspaper,
                        }
                        for xv in x_vals
                    ]
                )
                yp = pipe.predict(df_ch)
                ax_all.plot(pct_grid, yp, linewidth=1.9, color=CHANNEL_COLORS[ch], label=ch)
                curr_pct = (current[ch] - lo) / (hi - lo) * 100.0 if hi > lo else 0.0
                ax_all.scatter([curr_pct], [pred_val], color=CHANNEL_COLORS[ch], s=30, zorder=5)

            ax_all.set_title(
                "Cross-channel sensitivity (each channel varied across its observed range)",
                fontsize=9.5,
                fontweight="bold",
                loc="left",
                pad=8,
                color=INK,
            )
            ax_all.set_xlabel("Share of channel's observed max spend (%)", fontsize=8.5, color=MUTED)
            ax_all.set_ylabel("Sales (k)", fontsize=8.5, color=MUTED)
            ax_all.legend(frameon=False, fontsize=8, ncol=3, loc="upper left")
            style_axes(ax_all)
            fig_all.tight_layout(pad=1.2)
            st.pyplot(fig_all, clear_figure=True)

        # TAB 2: Budget Allocator & TV × Radio Synergy Heatmap
        with tab_alloc:
            fig_al, (ax_bar, ax_hm) = plt.subplots(1, 2, figsize=(10.2, 4.15), dpi=140)
            fig_al.patch.set_facecolor("#FFFFFF")

            y_pos = np.arange(len(FEATURES))
            h = 0.34
            curr_vals = [current[ch] for ch in FEATURES]
            opt_vals = [opt_alloc[ch] for ch in FEATURES]

            ax_bar.barh(y_pos + h / 2, curr_vals, height=h, color="#CBD5E1", label="Current ($K)")
            ax_bar.barh(y_pos - h / 2, opt_vals, height=h, color=INK, label="Suggested ($K)")
            ax_bar.set_yticks(y_pos)
            ax_bar.set_yticklabels(FEATURES, fontsize=9, color=INK)
            ax_bar.invert_yaxis()
            ax_bar.set_xlabel("Budget ($K)", fontsize=8.8, color=MUTED)
            ax_bar.set_title(
                f"Allocation for ${total_spend:,.1f}K total (+{max(lift, 0):.2f}k lift)",
                fontsize=10,
                fontweight="bold",
                loc="left",
                pad=10,
                color=INK,
            )
            ax_bar.legend(frameon=False, fontsize=8, loc="lower right")
            style_axes(ax_bar)
            ax_bar.xaxis.grid(True, color="#F1F5F9", linewidth=0.9)
            ax_bar.yaxis.grid(False)

            # TV × Radio synergy surface holding Newspaper fixed
            tv_s = np.linspace(bounds["TV"][0], bounds["TV"][1], 55)
            ra_s = np.linspace(bounds["Radio"][0], bounds["Radio"][1], 55)
            TT, RR = np.meshgrid(tv_s, ra_s)
            grid_df = pd.DataFrame(
                {
                    "TV": TT.ravel(),
                    "Radio": RR.ravel(),
                    "Newspaper": np.full(TT.size, newspaper),
                }
            )
            ZZ = pipe.predict(grid_df).reshape(TT.shape)
            im = ax_hm.contourf(TT, RR, ZZ, levels=14, cmap="Greens", alpha=0.88)
            ax_hm.contour(TT, RR, ZZ, levels=7, colors="#1E293B", linewidths=0.45, alpha=0.4)
            ax_hm.scatter(
                [tv],
                [radio],
                color=STATE_WARN,
                s=60,
                edgecolor="#FFFFFF",
                linewidth=1.3,
                label="Current",
                zorder=5,
            )
            ax_hm.scatter(
                [opt_alloc["TV"]],
                [opt_alloc["Radio"]],
                color=STATE_GOOD,
                s=60,
                marker="D",
                edgecolor="#FFFFFF",
                linewidth=1.2,
                label="Suggested",
                zorder=6,
            )
            cbar = fig_al.colorbar(im, ax=ax_hm, fraction=0.046, pad=0.04)
            cbar.ax.tick_params(labelsize=7.5, colors=MUTED)
            cbar.outline.set_edgecolor(BORDER)
            ax_hm.set_title(
                f"TV × Radio synergy (Newspaper = ${newspaper:.0f}K)",
                fontsize=10,
                fontweight="bold",
                loc="left",
                pad=10,
                color=INK,
            )
            ax_hm.set_xlabel("TV budget ($K)", fontsize=8.8, color=MUTED)
            ax_hm.set_ylabel("Radio budget ($K)", fontsize=8.8, color=MUTED)
            ax_hm.legend(frameon=False, fontsize=7.8, loc="upper left")
            style_axes(ax_hm)
            ax_hm.yaxis.grid(False)

            fig_al.tight_layout(pad=1.6)
            st.pyplot(fig_al, clear_figure=True)

            alloc_table = pd.DataFrame(
                [
                    {
                        "Channel": ch,
                        "Current ($K)": round(current[ch], 1),
                        "Suggested ($K)": round(opt_alloc[ch], 1),
                        "Shift ($K)": round(opt_alloc[ch] - current[ch], 1),
                        "Observed Range ($K)": f"{bounds[ch][0]:.1f}–{bounds[ch][1]:.1f}",
                    }
                    for ch in FEATURES
                ]
            )
            st.dataframe(alloc_table, width="stretch", hide_index=True)

        # TAB 3: Model Comparison (Underfit vs Optimal vs Overfit)
        with tab_compare:
            comp_df = pd.DataFrame(
                [
                    {
                        "Degree": d,
                        "Features": artifacts[d]["n_features"],
                        "Train R²": round(artifacts[d]["train_r2"], 4),
                        "Test R²": round(artifacts[d]["test_r2"], 4),
                        "5-Fold CV R²": round(artifacts[d]["cv_r2"], 4),
                        "MAE (k)": round(artifacts[d]["mae"], 3),
                        "RMSE (k)": round(artifacts[d]["rmse"], 3),
                    }
                    for d in (1, 2, 3, 4)
                ]
            )

            fig_cmp, (ax_r2, ax_avp) = plt.subplots(1, 2, figsize=(10.2, 3.85), dpi=140)
            fig_cmp.patch.set_facecolor("#FFFFFF")

            degs = np.array([1, 2, 3, 4])
            w = 0.27
            ax_r2.bar(degs - w, comp_df["Train R²"], width=w, color="#CBD5E1", label="Train R²")
            ax_r2.bar(degs, comp_df["Test R²"], width=w, color=INK, label="Test R²")
            ax_r2.bar(degs + w, comp_df["5-Fold CV R²"], width=w, color=ACCENT_RADIO, label="5-Fold CV R²")
            ax_r2.set_ylim(0.84, 1.015)
            ax_r2.set_xticks(degs)
            ax_r2.set_xticklabels([f"Deg {d}" for d in degs])
            ax_r2.set_ylabel("R² score", fontsize=8.8, color=MUTED)
            ax_r2.set_title("Bias–variance tradeoff by degree", fontsize=10, fontweight="bold", loc="left", pad=10, color=INK)
            ax_r2.legend(frameon=False, fontsize=7.8, loc="lower right")
            style_axes(ax_r2)

            y_pred_test = active_model["pred_test"]
            lim_lo = min(float(y_test.min()), float(y_pred_test.min())) - 1.0
            lim_hi = max(float(y_test.max()), float(y_pred_test.max())) + 1.0
            ax_avp.plot([lim_lo, lim_hi], [lim_lo, lim_hi], linestyle="--", color=MUTED, linewidth=1.2)
            ax_avp.scatter(
                y_test,
                y_pred_test,
                color=INK,
                s=34,
                alpha=0.8,
                edgecolor="#FFFFFF",
                linewidth=0.6,
            )
            ax_avp.set_xlim(lim_lo, lim_hi)
            ax_avp.set_ylim(lim_lo, lim_hi)
            ax_avp.set_xlabel("Actual Sales (k units)", fontsize=8.8, color=MUTED)
            ax_avp.set_ylabel("Predicted Sales (k units)", fontsize=8.8, color=MUTED)
            ax_avp.set_title(
                f"Test split: Actual vs. Predicted (deg {degree})",
                fontsize=10,
                fontweight="bold",
                loc="left",
                pad=10,
                color=INK,
            )
            style_axes(ax_avp)

            fig_cmp.tight_layout(pad=1.6)
            st.pyplot(fig_cmp, clear_figure=True)
            st.dataframe(comp_df, width="stretch", hide_index=True)
            st.caption(
                "Note how Degree 2 raises test R² from 0.8994 to 0.9869 by capturing TV saturation and TV×Radio interaction, "
                "while Degree 4 increases training R² to 0.9948 but degrades test R² to 0.9804 (overfitting)."
            )

        # TAB 4: Dataset & Polynomial Terms
        with tab_data:
            c_left, c_right = st.columns([1.2, 1.0], gap="medium")
            with c_left:
                st.markdown('<p class="section-heading">Top Standardized Polynomial Terms</p>', unsafe_allow_html=True)
                st.caption(f"Largest standardized coefficients for Degree {degree} ({active_model['n_features']} terms).")
                st.dataframe(
                    active_model["coefs"].head(12).round(4),
                    width="stretch",
                    hide_index=True,
                )
            with c_right:
                st.markdown('<p class="section-heading">Summary Statistics (200 rows)</p>', unsafe_allow_html=True)
                st.caption("Zero missing values; 80/20 split (160 train / 40 test, random_state=42).")
                st.dataframe(df.describe().round(2), width="stretch")

            st.markdown('<div class="section-rule"></div>', unsafe_allow_html=True)
            st.markdown('<p class="section-heading">Dataset Preview (first 25 rows)</p>', unsafe_allow_html=True)
            st.dataframe(df.head(25), width="stretch", hide_index=True)


if __name__ == "__main__":
    main()
