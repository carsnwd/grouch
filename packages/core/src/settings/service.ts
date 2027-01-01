import type { CatalogService } from "../catalog";
import type { EventId } from "../data";
import { Store } from "../shared";
import { CONFIDENCE_CONFIG, defaultSettings, type Settings } from "./defaults";

/** Stateful settings service: event weights, nomination value and
 *  cross-blend. Persistence is delegated by the composition root, which
 *  writes this snapshot together with the scenario into one record. */
export class SettingsService extends Store<Settings> {
  constructor(
    private readonly catalog: CatalogService,
    initial: Settings,
    private readonly save: () => void,
  ) {
    super(initial);
  }

  protected persist(): void {
    this.save();
  }

  setWeight = (event: EventId, weight: number): void => {
    const s = this.getSnapshot();
    if (
      !this.catalog.getEvent(event) ||
      !Number.isFinite(weight) ||
      weight < 0 ||
      s.weights[event] === weight
    )
      return;
    this.setState({ ...s, weights: { ...s.weights, [event]: weight } });
  };

  resetWeights = (): void => {
    const s = this.getSnapshot();
    const { weights } = defaultSettings(this.catalog);
    if (this.catalog.events.every(({ id }) => s.weights[id] === weights[id]))
      return;
    this.setState({ ...s, weights });
  };

  setNomValue = (nomValue: number): void => {
    const s = this.getSnapshot();
    if (
      !Number.isFinite(nomValue) ||
      nomValue < 0 ||
      nomValue > 1 ||
      s.nomValue === nomValue
    )
      return;
    this.setState({ ...s, nomValue });
  };

  setSnubValue = (snubValue: number): void => {
    const s = this.getSnapshot();
    if (
      !Number.isFinite(snubValue) ||
      snubValue < 0 ||
      snubValue > 1 ||
      s.snubValue === snubValue
    )
      return;
    this.setState({ ...s, snubValue });
  };

  setCrossBlend = (crossBlend: boolean): void => {
    const s = this.getSnapshot();
    if (s.crossBlend === crossBlend) return;
    this.setState({ ...s, crossBlend });
  };

  setTemperProbabilities = (temperProbabilities: boolean): void => {
    const s = this.getSnapshot();
    if (s.temperProbabilities === temperProbabilities) return;
    this.setState({ ...s, temperProbabilities });
  };

  setStabilitySigma = (stabilitySigma: number): void => {
    const s = this.getSnapshot();
    if (
      !Number.isFinite(stabilitySigma) ||
      stabilitySigma < 0 ||
      stabilitySigma > CONFIDENCE_CONFIG.maxSigma ||
      s.stabilitySigma === stabilitySigma
    )
      return;
    this.setState({ ...s, stabilitySigma });
  };
}
