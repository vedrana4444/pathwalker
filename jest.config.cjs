module.exports = {
    testEnvironment: 'node',
    transform: {
        '^.+\\.(js|jsx)$': 'babel-jest'
    },
    moduleFileExtensions: ['js', 'jsx'],
    roots: ['<rootDir>/src']
}
