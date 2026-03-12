# PlayML - Interactive Machine Learning Playground

Welcome to **PlayML**, a visually stunning and deeply interactive platform where users learn Machine Learning through intuition, gamified experiments, and story-driven lessons. The platform is designed to look like a futuristic ML laboratory where concepts are explored through interaction rather than traditional math-heavy tutorials.

## 🌟 Concept and Architecture

PlayML follows a unique pedagogical approach for every ML module:
1. **Story / Scenario**: Introduces a beginner-friendly real-world scenario (e.g., predicting house prices, filtering spam).
2. **Theory / Explanation**: Explains the core ML concept mathematically and conceptually in simple language.
3. **Visualization & Interaction**: Dynamic UI allowing you to slide weights, biases, and hyperparameters.
4. **Real-time Training**: Watch gradient descent happen via Canvas/D3 animations as the loss drops.

## 🚀 Key Features Include:

*   **Interactive Target Concepts**: Support for Linear Regression, Logistic Regression, Decision Trees, Random Forests, K-Means Clustering, and Neural Networks.
*   **Draw Your Own Dataset Sandbox**: Understand Model Capacity. Paint your own complex data distribution and see if a linear or dense neural model can separate it!
*   **ML Battle Arena**: The ultimate showdown. Compare two algorithms (e.g., Logistic vs. Random Forest) on a custom dataset and see them battle in a dual split-screen visualization to achieve highest accuracy.
*   **Reinforcement Learning Maze**: Train a robot dog using Q-Learning to navigate a frozen lake, adjusting Alpha and Gamma values on the fly.
*   **Local Execution**: Everything runs 100% inside your browser using **TensorFlow.js**, D3.js, and Chart.js.

## 🛠️ Stack and Technologies

*   **Core UI**: HTML5 + Vanilla CSS (Custom futuristic styling, no bloated frameworks).
*   **Logic & Routing**: Vanilla JavaScript Module-Based Architecture.
*   **Visualizations**: Canvas API, D3.js, Chart.js, GSAP for smooth layout transitions.
*   **Machine Learning Engine**: TensorFlow.js (`@tensorflow/tfjs`) for model orchestration and training.
*   **Testing**: Playwright automated E2E testing framework.

## 🏃 Getting Started (Local Development)

Since PlayML uses ES6 Modules or loads assets locally via `fetch` or `import` logic, you'll need a simple HTTP server to avoid CORS issues:

1. Clone the repository:
   ```bash
   git clone https://github.com/Jafrin-Alam-Prima/PlayML.git
   ```
2. Navigate to the project directory:
   ```bash
   cd PlayML
   ```
3. Run a local web server (e.g., `npx http-server` or Python's `http.server`):
   ```bash
   npx http-server ./ -p 8080 -c-1
   ```
4. Open your browser and navigate to `http://127.0.0.1:8080`!

## 🧪 Testing

We use Playwright for our UI end-to-end testing suite checking routing, element bindings, and Canvas loading parameters:
```bash
npm install
npx playwright test
```

Enjoy playing with AI!
