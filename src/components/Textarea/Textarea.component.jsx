import PropTypes from 'prop-types'
import styles from './Textarea.module.css'

const Textarea = ({ value, onChange, onKeyDown, rows = 14, className }) => {
    const textareaClassName = className ? `${styles.textarea} ${className}` : styles.textarea

    return (
        <textarea
            className={textareaClassName}
            value={value}
            onChange={onChange}
            onKeyDown={onKeyDown}
            rows={rows}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
        />
    )
}

Textarea.propTypes = {
    value: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    onKeyDown: PropTypes.func,
    rows: PropTypes.number,
    className: PropTypes.string
}

export default Textarea
