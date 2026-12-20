interface QrMatrixProps {
  matrix: boolean[][];
  dark?: boolean;
  size?: number;
}

export function QrMatrix({ matrix, dark = false, size = 168 }: QrMatrixProps) {
  const count = matrix.length;
  const cell = 10;
  const padding = 8;
  const viewBoxSize = count * cell + padding * 2;
  const fg = dark ? '#0f172a' : '#0f172a';
  const bg = '#ffffff';

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      role="img"
      aria-label="رمز الاستجابة السريعة المتجدد لتسجيل الحضور"
      className="rounded-lg block shrink-0"
    >
      <rect width={viewBoxSize} height={viewBoxSize} fill={bg} />
      {matrix.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={padding + c * cell}
              y={padding + r * cell}
              width={cell - 1}
              height={cell - 1}
              rx={1.5}
              fill={fg}
            />
          ) : null
        )
      )}
    </svg>
  );
}
