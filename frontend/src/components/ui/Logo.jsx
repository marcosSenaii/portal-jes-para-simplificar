/**
 * Brasão do Portal JES — elemento de assinatura visual da identidade,
 * inspirado nos escudos usados em competições esportivas (FIFA/UEFA/Copa do Mundo).
 * Um escudo geométrico simples, sem depender de nenhum arquivo de imagem externo.
 */
export default function Logo({ size = 32, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M20 0L38 6V20C38 31.5 30.8 40 20 44C9.2 40 2 31.5 2 20V6L20 0Z"
        fill="url(#jesShieldGradient)"
      />
      <path
        d="M20 4.4L34 9.2V20C34 29.3 28.4 36.3 20 39.6C11.6 36.3 6 29.3 6 20V9.2L20 4.4Z"
        fill="none"
        stroke="white"
        strokeOpacity="0.25"
        strokeWidth="1"
      />
      <path d="M13 27L20 12L27 27H22.5L20 21.5L17.5 27H13Z" fill="white" />
      <defs>
        <linearGradient id="jesShieldGradient" x1="2" y1="0" x2="38" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1355D8" />
          <stop offset="1" stopColor="#17D9BB" />
        </linearGradient>
      </defs>
    </svg>
  );
}
