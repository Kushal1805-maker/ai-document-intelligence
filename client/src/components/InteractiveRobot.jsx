import { useState, useEffect, useRef } from 'react';

const InteractiveRobot = () => {
    const [eyePosition, setEyePosition] = useState({ x: 0, y: 0 });
    const robotRef = useRef(null);

    useEffect(() => {
        const handleMouseMove = (e) => {
            if (robotRef.current) {
                const robotRect = robotRef.current.getBoundingClientRect();
                const robotCenterX = robotRect.left + robotRect.width / 2;
                const robotCenterY = robotRect.top + robotRect.height / 3; // Eyes are in upper third

                // Calculate angle and distance
                const deltaX = e.clientX - robotCenterX;
                const deltaY = e.clientY - robotCenterY;
                const angle = Math.atan2(deltaY, deltaX);

                // Limit eye movement range
                const maxDistance = 8;
                const distance = Math.min(maxDistance, Math.sqrt(deltaX * deltaX + deltaY * deltaY) / 30);

                const eyeX = Math.cos(angle) * distance;
                const eyeY = Math.sin(angle) * distance;

                setEyePosition({ x: eyeX, y: eyeY });
            }
        };

        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, []);

    return (
        <div ref={robotRef} className="relative w-48 h-48 mx-auto mb-8">
            {/* Robot Body */}
            <div className="absolute inset-0 flex items-center justify-center">
                <svg viewBox="0 0 200 200" className="w-full h-full">
                    {/* Head - Robotic rounded rectangle */}
                    <rect x="40" y="40" width="120" height="75" rx="18" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="3" />

                    {/* Antenna */}
                    <line x1="100" y1="40" x2="100" y2="20" stroke="#9CA3AF" strokeWidth="4" />
                    <circle cx="100" cy="17" r="5" fill="#10B981">
                        <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite" />
                    </circle>

                    {/* Face Screen - Visor style */}
                    <rect x="50" y="58" width="100" height="48" rx="10" fill="#1F2937" />
                    <rect x="50" y="58" width="100" height="12" rx="10" fill="#0EA5E9" opacity="0.4" />

                    {/* Left Eye */}
                    <g>
                        <circle cx="75" cy="75" r="15" fill="#0EA5E9" />
                        <circle
                            cx={75 + eyePosition.x}
                            cy={75 + eyePosition.y}
                            r="8"
                            fill="#FFFFFF"
                        />
                        <circle
                            cx={75 + eyePosition.x}
                            cy={75 + eyePosition.y}
                            r="5"
                            fill="#000000"
                        />
                    </g>

                    {/* Right Eye */}
                    <g>
                        <circle cx="125" cy="75" r="15" fill="#0EA5E9" />
                        <circle
                            cx={125 + eyePosition.x}
                            cy={75 + eyePosition.y}
                            r="8"
                            fill="#FFFFFF"
                        />
                        <circle
                            cx={125 + eyePosition.x}
                            cy={75 + eyePosition.y}
                            r="5"
                            fill="#000000"
                        />
                    </g>

                    {/* Smile */}
                    <path d="M 80 92 Q 100 102 120 92" stroke="#0EA5E9" strokeWidth="3" fill="none" strokeLinecap="round" />

                    {/* Body - More robotic */}
                    <rect x="70" y="120" width="60" height="55" rx="10" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="3" />

                    {/* Chest Panel with LED */}
                    <rect x="82" y="132" width="36" height="30" rx="5" fill="#0EA5E9" opacity="0.3" />
                    <circle cx="100" cy="147" r="6" fill="#10B981">
                        <animate attributeName="opacity" values="1;0.3;1" dur="1.5s" repeatCount="indefinite" />
                    </circle>
                    <line x1="85" y1="138" x2="115" y2="138" stroke="#0EA5E9" strokeWidth="2" opacity="0.6" />
                    <line x1="85" y1="156" x2="115" y2="156" stroke="#0EA5E9" strokeWidth="2" opacity="0.6" />

                    {/* Arms */}
                    <rect x="40" y="130" width="25" height="35" rx="8" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="2" />
                    <rect x="135" y="130" width="25" height="35" rx="8" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="2" />

                    {/* Hands */}
                    <circle cx="52" cy="170" r="8" fill="#0EA5E9" />
                    <circle cx="148" cy="170" r="8" fill="#0EA5E9" />

                    {/* Legs */}
                    <rect x="75" y="170" width="20" height="25" rx="5" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="2" />
                    <rect x="105" y="170" width="20" height="25" rx="5" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="2" />

                    {/* Feet */}
                    <ellipse cx="85" cy="195" rx="12" ry="6" fill="#0EA5E9" />
                    <ellipse cx="115" cy="195" rx="12" ry="6" fill="#0EA5E9" />
                </svg>
            </div>

            {/* Glow Effect */}
            <div className="absolute inset-0 bg-gradient-to-b from-blue-500/10 to-transparent rounded-full blur-xl"></div>
        </div>
    );
};

export default InteractiveRobot;
