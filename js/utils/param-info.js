/**
 * PlayML - Parameter Education Data
 * Explanations for various ML hyperparameters.
 */

window.ParamInfo = {
    'learning_rate': {
        title: 'Learning Rate',
        desc: 'Controls how much the model changes its internal parameters in response to the estimated error each time the model weights are updated.',
        tip: 'Too high? The model might overshoot the optimum. Too low? Training will be painfully slow.'
    },
    'epochs': {
        title: 'Epochs',
        desc: 'One epoch is when an ENTIRE dataset is passed forward and backward through the neural network exactly once.',
        tip: 'More epochs allow the model to learn more, but can lead to overfitting.'
    },
    'batch_size': {
        title: 'Batch Size',
        desc: 'The number of training examples utilized in one iteration.',
        tip: 'Small batches are noisy but can help escape local minima. Large batches are stable but memory-intensive.'
    },
    'neurons': {
        title: 'Neurons per Layer',
        desc: 'The number of mathematical units in a hidden layer. More neurons allow for more complex pattern recognition.',
        tip: 'Adding too many neurons can lead to overfitting (memorizing data).'
    },
    'layers': {
        title: 'Hidden Layers',
        desc: 'Layers between the input and output. Deep networks (many layers) can learn hierarchical features.',
        tip: 'Depth is the key to Deep Learning, but makes training harder (vanishing gradients).'
    },
    'polynomial_degree': {
        title: 'Polynomial Degree',
        desc: 'The highest power of the input variable used in the regression equation.',
        tip: 'Degree 1 is a line. Degree 10 can curve wildly to hit every point (overfitting).'
    },
    'tree_depth': {
        title: 'Tree Depth',
        desc: 'The maximum distance from the root of the decision tree to any leaf.',
        tip: 'Deep trees create very specific rules, which often fail on new data.'
    },
    'epsilon': {
        title: 'Epsilon (Exploration)',
        desc: 'In Reinforcement Learning, the probability of choosing a random action instead of the best known action.',
        tip: 'High epsilon = Explorer. Low epsilon = Exploiter.'
    },
    'gamma': {
        title: 'Gamma (Discount Factor)',
        desc: 'Determines the importance of future rewards. A value of 0 makes the agent "myopic" (only cares about immediate rewards).',
        tip: 'Set this high to make the agent plan for long-term goals.'
    }
};
