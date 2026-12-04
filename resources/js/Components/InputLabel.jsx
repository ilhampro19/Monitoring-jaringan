export default function InputLabel({ value, required = false, className = '', children, ...props }) {
    return (
        <label {...props} className={`form-label ${required ? 'form-label-required' : ''} ${className}`}>
            {value ? value : children}
        </label>
    );
}
