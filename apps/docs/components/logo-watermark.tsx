import { GuardraylCubeMark } from "./logo";

export function LogoWatermark() {
  return (
    <div className="guardrayl-bg-watermark" aria-hidden="true">
      <GuardraylCubeMark
        gradientId="guardrayl-watermark-shade-primary"
        className="guardrayl-bg-watermark-primary"
      />
      <div className="guardrayl-bg-watermark-roam-x">
        <div className="guardrayl-bg-watermark-roam-y">
          <GuardraylCubeMark
            gradientId="guardrayl-watermark-shade-roam"
            className="guardrayl-bg-watermark-roam"
          />
        </div>
      </div>
    </div>
  );
}
