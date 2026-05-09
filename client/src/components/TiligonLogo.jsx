const TiligonLogo = ({ size = 32, className = "" }) => {
    return (
        <div className={`flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
            <img
                src="/src/assets/tiligon-logo.png"
                alt="Tiligon Logo"
                width={size}
                height={size}
                className="object-contain"
                onError={(e) => {
                    // Fallback to text if image fails to load
                    e.target.style.display = 'none';
                    const fallback = document.createElement('div');
                    fallback.textContent = 'T';
                    fallback.className = 'flex items-center justify-center font-bold text-current';
                    fallback.style.width = size + 'px';
                    fallback.style.height = size + 'px';
                    fallback.style.fontSize = (size * 0.6) + 'px';
                    e.target.parentNode.appendChild(fallback);
                }}
            />
        </div>
    );
};

export default TiligonLogo;