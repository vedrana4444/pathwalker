import PropTypes from 'prop-types'
import styles from './Button.module.css'

const Button = ({ children, onClick, type = 'button', className }) => {
    const buttonClassName = className ? `${styles.button} ${className}` : styles.button

    return (
        <button type={type} className={buttonClassName} onClick={onClick}>
            {children}
        </button>
    )
}

Button.propTypes = {
    children: PropTypes.node.isRequired,
    onClick: PropTypes.func,
    type: 'button',
    className: PropTypes.string
}

export default Button
