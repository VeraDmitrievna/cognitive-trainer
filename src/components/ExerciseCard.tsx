import "./ExerciseCard.css";
type ExerciseCardProps = {
    title: string;
    description: string;
    color: "green" | "blue" | "peach";
    illustration: "road" | "memory" | "faces";
    onStart: () => void;
};
function ExerciseIllustration({
    type,
}: {
    type: ExerciseCardProps["illustration"];
}) {
    if (type === "road") {
        return (
            <svg viewBox="0 0 160 110" className="exercise-illustration">
                <path 
                d="M48 5 L48 105 M112 5 L112 105"
                stroke="#78927E"
                strokeWidth="3"
                strokeDasharray="8 7"
                />
                <rect x="12" y="55" width="40" height="23" rx="6" fill="#527B68" />
                <rect x="19" y="46" width="24" height="15" rx="5" fill="#527B68" />
                <circle cx="22" cy="80" r="6" fill="#34443F" />
                <circle cx="43" cy="80" r ="6"  fill="#34443F" />
                <rect x="101" y="25" width="45" height="29" rx="5" fill="#91A9B4" />
                <rect x="108" y="30" width="15" height="12" rx="2" fill="#E4EBED" />
                <circle cx="111" cy="57" r="6" fill="#34443F" />
                <circle cx="136" cy="57" r="6" fill="#34443F" />
            </svg>
        );
    }
    if (type === "memory") {
        return (
            <svg viewBox="0 0 160 110" className="exercise-illustration">
                {Array.from({ length: 25 }, (_, i) => {
                    const active = [2, 6, 12, 18, 22].includes(i);
                    return (
                        <rect 
                        key={i}
                        x={25 + (i % 5) * 23}
                        y={5 + Math.floor(i / 5) * 21}
                        width="18"
                        height="16"
                        rx="4"
                        fill={active ? "#527B80" : "#C6D5D8"}
                        />
                    );
                })}
            </svg>
        );
    }
    if (type === "faces") {
    return (
        <svg viewBox="0 0 160 110" className="exercise-illustration">
            {[0, 1, 2].map((i) => (
                <g key={i}>
                    <rect
                    x={13 + i * 48}
                    y="10"
                    width="40"
                    height="90"
                    rx="9"
                    fill="#E6D2BE"
                    />
                    <circle
                    cx={33 + i * 48}
                    cy="43"
                    r="14"
                    fill="#B98F72"
                    />
                    <path
                    d={`M${19 + i * 48} 39 Q${33 + i * 48} 16 ${47 + i * 48} 39`}
                    fill="#6B5548"
                    />
                    <circle cx={28 + i * 48} cy="43" r="1.5" fill="#34443F" />
                    <circle cx={38 + i * 48} cy="43" r="1.5" fill="#34443F" />
                    <path 
                    d={`M${20 + i * 48} 83 Q${33 + i * 48} 60 ${46 + i * 48} 83`}
                    fill="#A47B65"
                    />
                </g>
            ))}
        </svg>
    );
}
}
function ExerciseCard({
    title,
    description,
    color,
    illustration,
    onStart,
}: ExerciseCardProps) {
    return (
        <article className={`exercise-card ${color}`}
           onClick={onStart}
           onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onStart();
            }
           }}
           tabIndex={0}> 
        <h2>{title}</h2>
        <div className="exercise-illustration-container">
            <ExerciseIllustration type={illustration} />
        </div>
        <p>{description}</p>
        <button
        className="exercise-start-button"
        onClick={(event) => {
            event.stopPropagation();
            onStart();
        }}
        >
            Начать
        </button>
        </article>
    );
}
export default ExerciseCard;