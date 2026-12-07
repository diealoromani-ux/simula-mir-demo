import React from 'react';

interface IconProps {
  className?: string;
}

/**
 * 1. Símbolo estilo Canva para "Enfoque":
 * Diana pastel multicapa con lupa y destello creativo.
 */
export const IconSurgicalFocus: React.FC<IconProps> = ({
  className = 'w-8 h-8',
}) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Círculo exterior celeste pastel */}
    <circle
      cx="19"
      cy="20"
      r="14"
      fill="#BAE6FD"
      stroke="#0284C7"
      strokeWidth="1.8"
    />
    {/* Anillo intermedio lavanda */}
    <circle
      cx="19"
      cy="20"
      r="9.5"
      fill="#E0E7FF"
      stroke="#4F46E5"
      strokeWidth="1.6"
    />
    {/* Centro coral pastel */}
    <circle
      cx="19"
      cy="20"
      r="4.8"
      fill="#FDA4AF"
      stroke="#E11D48"
      strokeWidth="1.6"
    />
    {/* Flecha / puntero estilo sticker */}
    <path
      d="M31 8L21.5 17.5"
      stroke="#1E293B"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M28 7L32 7L32 11"
      fill="#FDE68A"
      stroke="#1E293B"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Estrella decorativa estilo Canva */}
    <path
      d="M9 9L10.2 11.3L12.5 12.5L10.2 13.7L9 16L7.8 13.7L5.5 12.5L7.8 11.3L9 9Z"
      fill="#FDE047"
      stroke="#CA8A04"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * 2. Símbolo estilo Canva para "Orienta / Pistas":
 * Tarjeta clínica con marcador fluorescente menta y lupa pastel.
 */
export const IconXRayScanner: React.FC<IconProps> = ({
  className = 'w-8 h-8',
}) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Hoja de fondo crema/menta */}
    <rect
      x="6"
      y="5"
      width="22"
      height="27"
      rx="5"
      fill="#ECFDF5"
      stroke="#059669"
      strokeWidth="1.8"
    />
    {/* Franjas resaltadas estilo marcador pastel */}
    <rect x="10" y="10" width="14" height="3.8" rx="1.9" fill="#6EE7B7" />
    <rect x="10" y="16" width="11" height="3.8" rx="1.9" fill="#FDE68A" />
    <rect x="10" y="22" width="13" height="3.8" rx="1.9" fill="#BAE6FD" />
    {/* Lupa superpuesta estilo sticker */}
    <circle
      cx="26"
      cy="25"
      r="7.5"
      fill="#A7F3D0"
      fillOpacity="0.85"
      stroke="#047857"
      strokeWidth="2"
    />
    <path
      d="M31.5 30.5L35.5 34.5"
      stroke="#047857"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    {/* Brillo del cristal */}
    <path
      d="M23.5 22C24.5 21 26.2 21 27.2 22"
      stroke="#FFFFFF"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * 3. Símbolo estilo Canva para "Distractores":
 * Dos tarjetas flotantes en abanico (una trampa descartada en rosa pastel y la correcta en menta).
 */
export const IconDistractorAutopsy: React.FC<IconProps> = ({
  className = 'w-8 h-8',
}) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Tarjeta izquierda: Trampa / Distractor (Rosa Pastel) */}
    <g transform="rotate(-8 14 20)">
      <rect
        x="5"
        y="8"
        width="17"
        height="22"
        rx="4.5"
        fill="#FFE4E6"
        stroke="#E11D48"
        strokeWidth="1.8"
      />
      <path
        d="M10.5 15.5L16.5 21.5M16.5 15.5L10.5 21.5"
        stroke="#E11D48"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </g>
    {/* Tarjeta derecha: Opción Correcta (Menta Pastel) */}
    <g transform="rotate(7 26 21)">
      <rect
        x="18"
        y="9"
        width="17"
        height="22"
        rx="4.5"
        fill="#D1FAE5"
        stroke="#059669"
        strokeWidth="1.8"
      />
      <path
        d="M22.5 20.5L25.5 23.5L31 17"
        stroke="#059669"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  </svg>
);

/**
 * 4. Símbolo estilo Canva para "Algoritmo y Perla":
 * Bombilla de idea brillante en amarillo mantequilla con nodos de ruta en lavanda.
 */
export const IconDecisionAlgorithm: React.FC<IconProps> = ({
  className = 'w-8 h-8',
}) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Rayos de luz pastel */}
    <path
      d="M20 4V6.5M8.5 9.5L10.5 11.2M31.5 9.5L29.5 11.2"
      stroke="#D97706"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Globo de la bombilla / Perla MIR */}
    <path
      d="M13 17.5C13 13.3579 16.134 10 20 10C23.866 10 27 13.3579 27 17.5C27 20.4 25.3 22.7 23.5 24.1V26.5H16.5V24.1C14.7 22.7 13 20.4 13 17.5Z"
      fill="#FEF08A"
      stroke="#D97706"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    {/* Base de conexión */}
    <rect
      x="16.5"
      y="26.5"
      width="7"
      height="3.5"
      rx="1.5"
      fill="#DDD6FE"
      stroke="#6D28D9"
      strokeWidth="1.6"
    />
    {/* Nodos de algoritmo inferiores */}
    <path
      d="M20 30V33.5M20 33.5H11M20 33.5H29"
      stroke="#6D28D9"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <circle
      cx="11"
      cy="34"
      r="2.8"
      fill="#C4B5FD"
      stroke="#6D28D9"
      strokeWidth="1.5"
    />
    <circle
      cx="20"
      cy="34"
      r="2.8"
      fill="#A7F3D0"
      stroke="#059669"
      strokeWidth="1.5"
    />
    <circle
      cx="29"
      cy="34"
      r="2.8"
      fill="#BAE6FD"
      stroke="#0284C7"
      strokeWidth="1.5"
    />
  </svg>
);
