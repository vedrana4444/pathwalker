import js from '@eslint/js'
import react from 'eslint-plugin-react'
import prettier from 'eslint-plugin-prettier'
import parser from '@babel/eslint-parser'

export default [
    js.configs.recommended,
    {
        files: ['**/*.js', '**/*.jsx'],
        languageOptions: {
            parser,
            parserOptions: {
                ecmaVersion: 'latest',
                sourceType: 'module',
                ecmaFeatures: { jsx: true },
                requireConfigFile: false,
                babelOptions: {
                    presets: ['@babel/preset-react']
                }
            },
            globals: {
                document: 'readonly',
                window: 'readonly'
            }
        },
        plugins: {
            react,
            prettier
        },
        rules: {
            'prettier/prettier': [
                'error',
                {
                    semi: false,
                    singleQuote: true,
                    printWidth: 100,
                    trailingComma: 'none',
                    tabWidth: 4,
                    useTabs: false
                }
            ],
            'react/react-in-jsx-scope': 'off',
            'react/jsx-uses-react': 'error',
            'no-unused-vars': 'off'
        },
        settings: {
            react: { version: 'detect' }
        }
    }
]
