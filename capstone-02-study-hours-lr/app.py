from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import streamlit as st
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

DATA_PATH = Path(__file__).parent / "score.csv"


@st.cache_data
def load_data(path: Path) -> pd.DataFrame:
    """Load the study hours and scores dataset."""
    return pd.read_csv(path)


@st.cache_resource
def train_model(
    df: pd.DataFrame,
) -> tuple[LinearRegression, dict[str, float], pd.DataFrame, pd.DataFrame]:
    """Train an 80/20 Simple Linear Regression model and return splits and metrics."""
    X = df[["Hours"]]
    y = df["Scores"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    model = LinearRegression()
    model.fit(X_train, y_train)

    train_pred = model.predict(X_train)
    test_pred = model.predict(X_test)

    metrics = {
        "r2": float(r2_score(y_test, test_pred)),
        "mae": float(mean_absolute_error(y_test, test_pred)),
        "rmse": float(np.sqrt(mean_squared_error(y_test, test_pred))),
        "slope": float(model.coef_[0]),
        "intercept": float(model.intercept_),
        "train_size": int(len(X_train)),
        "test_size": int(len(X_test)),
    }

    test_results = (
        pd.DataFrame(
            {
                "Hours": X_test["Hours"].to_numpy(),
                "Actual": y_test.to_numpy(),
                "Predicted": np.round(test_pred, 2),
                "Residual": np.round(y_test.to_numpy() - test_pred, 2),
            }
        )
        .sort_values("Hours")
        .reset_index(drop=True)
    )

    split_diagnostics = pd.concat(
        [
            pd.DataFrame(
                {
                    "Split": "Train",
                    "Actual": y_train.to_numpy(),
                    "Predicted": train_pred,
                    "Residual": y_train.to_numpy() - train_pred,
                }
            ),
            pd.DataFrame(
                {
                    "Split": "Test",
                    "Actual": y_test.to_numpy(),
                    "Predicted": test_pred,
                    "Residual": y_test.to_numpy() - test_pred,
                }
            ),
        ],
        ignore_index=True,
    )

    return model, metrics, test_results, split_diagnostics


def _style_axis(ax: plt.Axes) -> None:
    """Apply clean white background, light gray grid, and minimal spines."""
    ax.set_facecolor("white")
    ax.grid(True, linestyle="--", linewidth=0.6, color="#e2e8f0", zorder=0)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color("#cbd5e1")
    ax.spines["bottom"].set_color("#cbd5e1")
    ax.tick_params(colors="#475569", labelsize=9)


def build_regression_plot(
    df: pd.DataFrame,
    slope: float,
    intercept: float,
    hours_input: float,
    predicted_score: float,
) -> plt.Figure:
    """Plot observed points, fitted regression line, and highlighted prediction."""
    fig, ax = plt.subplots(figsize=(8.2, 5.0), dpi=150)
    fig.patch.set_facecolor("white")
    _style_axis(ax)

    x_low = max(0.0, min(float(df["Hours"].min()), hours_input) - 0.6)
    x_high = max(float(df["Hours"].max()), hours_input) + 0.6
    y_low = min(0.0, float(df["Scores"].min()), predicted_score)
    y_high = max(float(df["Scores"].max()), predicted_score) + 8.0

    ax.set_xlim(x_low, x_high)
    ax.set_ylim(y_low, y_high)

    ax.scatter(
        df["Hours"],
        df["Scores"],
        color="#64748b",
        alpha=0.85,
        s=58,
        edgecolors="white",
        linewidth=0.7,
        label="Observed data",
        zorder=3,
    )

    x_line = np.linspace(x_low, x_high, 100)
    y_line = slope * x_line + intercept

    ax.plot(
        x_line,
        y_line,
        color="#1e3a8a",
        linewidth=2.3,
        label="Regression line",
        zorder=4,
    )

    ax.plot(
        [hours_input, hours_input],
        [y_low, predicted_score],
        color="#dc2626",
        linestyle=":",
        linewidth=1.1,
        alpha=0.55,
        zorder=2,
    )
    ax.plot(
        [x_low, hours_input],
        [predicted_score, predicted_score],
        color="#dc2626",
        linestyle=":",
        linewidth=1.1,
        alpha=0.55,
        zorder=2,
    )

    ax.scatter(
        [hours_input],
        [predicted_score],
        color="#dc2626",
        s=105,
        edgecolors="white",
        linewidth=1.3,
        label=f"Prediction ({hours_input:.2f} hrs, {predicted_score:.2f} marks)",
        zorder=5,
    )

    x_mid = (x_low + x_high) / 2
    offset_x = -12 if hours_input >= x_mid else 12
    ha_align = "right" if hours_input >= x_mid else "left"
    ax.annotate(
        f"{predicted_score:.2f}",
        xy=(hours_input, predicted_score),
        xytext=(offset_x, 8),
        textcoords="offset points",
        ha=ha_align,
        va="bottom",
        fontsize=9,
        fontweight="bold",
        color="#991b1b",
        bbox=dict(
            boxstyle="round,pad=0.25",
            facecolor="white",
            edgecolor="#fecaca",
            linewidth=0.8,
        ),
        zorder=6,
    )

    ax.set_title(
        "Study Hours vs. Marks",
        loc="left",
        fontsize=12,
        fontweight="bold",
        color="#0f172a",
        pad=12,
    )
    ax.set_xlabel("Study Hours", fontsize=10, color="#334155", labelpad=6)
    ax.set_ylabel("Scores", fontsize=10, color="#334155", labelpad=6)
    ax.legend(
        loc="upper left",
        frameon=True,
        facecolor="white",
        edgecolor="#e2e8f0",
        framealpha=0.95,
        fontsize=9,
    )

    fig.tight_layout()
    return fig


def build_diagnostics_plot(split_diagnostics: pd.DataFrame) -> plt.Figure:
    """Plot Actual vs. Predicted and Residuals vs. Predicted across splits."""
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(8.2, 4.4), dpi=150)
    fig.patch.set_facecolor("white")

    train_df = split_diagnostics[split_diagnostics["Split"] == "Train"]
    test_df = split_diagnostics[split_diagnostics["Split"] == "Test"]

    _style_axis(ax1)
    ax1.scatter(
        train_df["Actual"],
        train_df["Predicted"],
        color="#64748b",
        alpha=0.8,
        s=50,
        edgecolors="white",
        linewidth=0.6,
        label="Train",
        zorder=3,
    )
    ax1.scatter(
        test_df["Actual"],
        test_df["Predicted"],
        color="#1e3a8a",
        alpha=0.95,
        s=62,
        edgecolors="white",
        linewidth=0.7,
        label="Test",
        zorder=4,
    )
    min_val = float(
        min(split_diagnostics["Actual"].min(), split_diagnostics["Predicted"].min())
    )
    max_val = float(
        max(split_diagnostics["Actual"].max(), split_diagnostics["Predicted"].max())
    )
    ax1.plot(
        [min_val, max_val],
        [min_val, max_val],
        color="#1e3a8a",
        linestyle="--",
        linewidth=1.4,
        label="Ideal fit",
        zorder=2,
    )
    ax1.set_title(
        "Actual vs. Predicted",
        loc="left",
        fontsize=11,
        fontweight="bold",
        color="#0f172a",
        pad=10,
    )
    ax1.set_xlabel("Actual Scores", fontsize=9.5, color="#334155")
    ax1.set_ylabel("Predicted Scores", fontsize=9.5, color="#334155")
    ax1.legend(
        loc="upper left",
        frameon=True,
        facecolor="white",
        edgecolor="#e2e8f0",
        fontsize=8.5,
    )

    _style_axis(ax2)
    ax2.axhline(0, color="#1e3a8a", linestyle="--", linewidth=1.4, zorder=2)
    ax2.scatter(
        train_df["Predicted"],
        train_df["Residual"],
        color="#64748b",
        alpha=0.8,
        s=50,
        edgecolors="white",
        linewidth=0.6,
        label="Train",
        zorder=3,
    )
    ax2.scatter(
        test_df["Predicted"],
        test_df["Residual"],
        color="#1e3a8a",
        alpha=0.95,
        s=62,
        edgecolors="white",
        linewidth=0.7,
        label="Test",
        zorder=4,
    )
    ax2.set_title(
        "Residuals vs. Predicted",
        loc="left",
        fontsize=11,
        fontweight="bold",
        color="#0f172a",
        pad=10,
    )
    ax2.set_xlabel("Predicted Scores", fontsize=9.5, color="#334155")
    ax2.set_ylabel("Residual (Actual - Predicted)", fontsize=9.5, color="#334155")
    ax2.legend(
        loc="upper left",
        frameon=True,
        facecolor="white",
        edgecolor="#e2e8f0",
        fontsize=8.5,
    )

    fig.tight_layout()
    return fig


def build_distribution_plot(df: pd.DataFrame) -> plt.Figure:
    """Plot distributions of Study Hours and Scores with mean markers."""
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(8.2, 4.2), dpi=150)
    fig.patch.set_facecolor("white")

    for ax, col, label in [
        (ax1, "Hours", "Study Hours"),
        (ax2, "Scores", "Exam Scores"),
    ]:
        _style_axis(ax)
        ax.hist(
            df[col],
            bins=7,
            color="#64748b",
            alpha=0.82,
            edgecolor="white",
            linewidth=1.0,
            zorder=3,
        )
        mean_val = float(df[col].mean())
        ax.axvline(
            mean_val,
            color="#1e3a8a",
            linestyle="--",
            linewidth=1.8,
            label=f"Mean: {mean_val:.2f}",
            zorder=4,
        )
        ax.set_title(
            f"{label} Distribution",
            loc="left",
            fontsize=11,
            fontweight="bold",
            color="#0f172a",
            pad=10,
        )
        ax.set_xlabel(label, fontsize=9.5, color="#334155")
        ax.set_ylabel("Count", fontsize=9.5, color="#334155")
        ax.legend(
            loc="upper right",
            frameon=True,
            facecolor="white",
            edgecolor="#e2e8f0",
            fontsize=8.5,
        )

    fig.tight_layout()
    return fig


def _init_hours_state() -> None:
    """Initialize synchronized numeric input and slider state."""
    if "hours" not in st.session_state:
        st.session_state.hours = 9.25
    if "hours_input" not in st.session_state:
        st.session_state.hours_input = 9.25
    if "hours_slider" not in st.session_state:
        st.session_state.hours_slider = 9.25


def _sync_from_input() -> None:
    val = float(st.session_state.hours_input)
    st.session_state.hours = val
    st.session_state.hours_slider = val


def _sync_from_slider() -> None:
    val = float(st.session_state.hours_slider)
    st.session_state.hours = val
    st.session_state.hours_input = val


def main() -> None:
    st.set_page_config(
        page_title="Study Hours vs. Marks - Linear Regression",
        layout="wide",
    )

    _init_hours_state()

    st.title("Study Hours vs. Marks")
    st.caption(
        "Simple Linear Regression trained on student study hours and exam scores."
    )

    df = load_data(DATA_PATH)
    model, metrics, test_results, split_diagnostics = train_model(df)

    left_col, right_col = st.columns([1.05, 1.95], gap="large")

    with left_col:
        st.subheader("Score Prediction")
        st.number_input(
            "Study Hours",
            min_value=0.0,
            max_value=24.0,
            step=0.25,
            format="%.2f",
            key="hours_input",
            on_change=_sync_from_input,
        )
        st.slider(
            "Adjust hours",
            min_value=0.0,
            max_value=24.0,
            step=0.25,
            key="hours_slider",
            on_change=_sync_from_slider,
            label_visibility="collapsed",
        )

        hours_input = float(st.session_state.hours)
        predicted_score = float(
            model.predict(pd.DataFrame({"Hours": [hours_input]}))[0]
        )
        mean_score = float(df["Scores"].mean())

        st.metric(
            "Predicted Score",
            f"{predicted_score:.2f}",
            delta=f"{predicted_score - mean_score:+.2f} vs. dataset mean ({mean_score:.1f})",
            delta_color="off",
        )
        if predicted_score > 100.0:
            st.caption(
                "Linear extrapolation exceeds 100 marks at this study duration."
            )

        st.divider()

        st.subheader("Model Evaluation")
        st.caption(
            f"80/20 train-test split (random_state=42): {metrics['train_size']} train, {metrics['test_size']} test"
        )
        m1, m2, m3 = st.columns(3)
        m1.metric("R²", f"{metrics['r2']:.4f}")
        m2.metric("MAE", f"{metrics['mae']:.2f}")
        m3.metric("RMSE", f"{metrics['rmse']:.2f}")

        p1, p2 = st.columns(2)
        p1.metric("Slope", f"{metrics['slope']:.4f}")
        p2.metric("Intercept", f"{metrics['intercept']:.4f}")

        st.code(
            f"Scores = {metrics['slope']:.4f} * Hours + {metrics['intercept']:.4f}",
            language=None,
        )

    with right_col:
        tab_fit, tab_diag, tab_dist = st.tabs(
            ["Regression Fit", "Residuals and Fit Check", "Distributions"]
        )

        with tab_fit:
            fig_fit = build_regression_plot(
                df=df,
                slope=metrics["slope"],
                intercept=metrics["intercept"],
                hours_input=hours_input,
                predicted_score=predicted_score,
            )
            st.pyplot(fig_fit)
            plt.close(fig_fit)

        with tab_diag:
            fig_diag = build_diagnostics_plot(split_diagnostics)
            st.pyplot(fig_diag)
            plt.close(fig_diag)

        with tab_dist:
            fig_dist = build_distribution_plot(df)
            st.pyplot(fig_dist)
            plt.close(fig_dist)

    st.divider()

    st.subheader("Exploratory Data Analysis and Test Results")
    rows, cols = df.shape
    corr = float(df["Hours"].corr(df["Scores"]))
    e1, e2, e3, e4 = st.columns(4)
    e1.metric("Rows", str(rows))
    e2.metric("Columns", f"{cols} ({', '.join(df.columns)})")
    e3.metric("Hours Range", f"{df['Hours'].min():.1f} - {df['Hours'].max():.1f}")
    e4.metric("Correlation (r)", f"{corr:.4f}")

    c1, c2, c3 = st.columns([1.0, 1.1, 1.2], gap="medium")
    with c1:
        st.write("Dataset Preview")
        show_all = st.checkbox("Show all 25 rows", value=False)
        preview_df = df if show_all else df.head(10)
        st.dataframe(preview_df, hide_index=True, width="stretch")

    with c2:
        st.write("Summary Statistics")
        st.dataframe(df.describe().round(2), width="stretch")

    with c3:
        st.write("Test Set Predictions (5 samples)")
        st.dataframe(test_results, hide_index=True, width="stretch")


if __name__ == "__main__":
    main()
