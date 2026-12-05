import { SettingsGroup } from '../SettingsGroup/index.tsx';
import { TvHelp } from '../TvHelp/index.tsx';
import './index.css';

export function ControlsHelp({ vr = false }: { vr?: boolean }) {
    return (
        <SettingsGroup label="Controls">
            <div class="controls-help">
                <p class="controls-help__text">
                    Keyboard: default keys — ← / → or O / P — move · ↑ / Q — jump · ↓ / A — crouch ·
                    Space / M — fire
                </p>
                <p class="controls-help__text">
                    Tap fire to shoot. Hold fire to launch a rocket. Pause — pause / resume · Escape
                    — title
                </p>
                {vr && (
                    <p class="controls-help__text">
                        Quest 3S · Enter VR to leave the browser window · Left stick: move, jump /
                        crouch · Right controller: trigger — rocket, B — bullets, A — start / resume
                        / jump · Left Y: pause / resume
                    </p>
                )}
                <TvHelp />
            </div>
        </SettingsGroup>
    );
}
