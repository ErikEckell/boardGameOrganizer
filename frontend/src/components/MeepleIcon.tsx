import SvgIcon, { type SvgIconProps } from '@mui/material/SvgIcon';

/** The wooden figure that stands for each player, and the logo of the app. */
export function MeepleIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props} viewBox="76 66 360 388">
      <circle cx="256" cy="136" r="66" />
      <path d="M256 184C200 188 112 222 84 262c-16 24 2 42 30 42h66c-10 40-48 84-68 116-10 18 0 30 18 30h82c16 0 24-8 30-24l14-36 14 36c6 16 14 24 30 24h82c18 0 28-12 18-30-20-32-58-76-68-116h66c28 0 46-18 30-42-28-40-116-74-172-78z" />
    </SvgIcon>
  );
}
