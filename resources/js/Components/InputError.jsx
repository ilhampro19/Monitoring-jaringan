export default function InputError({ message, className = '', ...props }) {
    return message ? (
        <p {...props} role="alert" className={`form-error ${className}`}>
            {message}
        </p>
    ) : null;
}
