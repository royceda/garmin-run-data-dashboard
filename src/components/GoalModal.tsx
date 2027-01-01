import { useEffect, useState, type FormEvent } from 'react';
import { Minus, Plus, Target } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n';
import { clamp } from '../lib/format';
import { MAX_WEEKLY_GOAL, MIN_WEEKLY_GOAL } from '../lib/runMeta';
import { Modal } from './Modal';

interface GoalModalProps {
  open: boolean;
  onClose: () => void;
}

const PRESETS = [30, 40, 50, 60];
const SLIDER_MIN = 10;
const SLIDER_MAX = 80;

export function GoalModal({ open, onClose }: GoalModalProps) {
  const { goalKm, setGoalKm, notify } = useApp();
  const { t } = useI18n();
  const [draft, setDraft] = useState(goalKm);

  useEffect(() => {
    if (open) setDraft(goalKm);
  }, [open, goalKm]);

  const adjust = (delta: number) => {
    setDraft((current) => clamp(current + delta, MIN_WEEKLY_GOAL, MAX_WEEKLY_GOAL));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setGoalKm(draft);
    notify(t('Objectif hebdomadaire mis à jour : {km} km', { km: draft }), 'success');
    onClose();
  };

  const sliderValue = clamp(draft, SLIDER_MIN, SLIDER_MAX);
  const fillPercent = ((sliderValue - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)) * 100;

  return (
    <Modal open={open} onClose={onClose} eyebrow={t('Cap sur la semaine')} title={t('Quel est votre objectif ?')} size="sm">
      <form className="goal-form" onSubmit={handleSubmit}>
        <p className="goal-form__intro">
          {t('Choisissez une distance hebdomadaire réaliste. Stride suit votre progression et vous indique ce qu’il reste à parcourir.')}
        </p>

        <div className="goal-stepper">
          <button
            type="button"
            className="goal-stepper__btn"
            onClick={() => adjust(-5)}
            aria-label={t('Diminuer l’objectif de 5 kilomètres')}
          >
            <Minus size={20} aria-hidden="true" />
          </button>
          <div className="goal-stepper__value">
            <input
              type="number"
              inputMode="numeric"
              min={MIN_WEEKLY_GOAL}
              max={MAX_WEEKLY_GOAL}
              step={1}
              value={draft}
              onChange={(event) => {
                const next = event.target.valueAsNumber;
                if (Number.isFinite(next)) {
                  setDraft(clamp(Math.round(next), MIN_WEEKLY_GOAL, MAX_WEEKLY_GOAL));
                }
              }}
              aria-label={t('Objectif hebdomadaire en kilomètres')}
            />
            <span>{t('km / semaine')}</span>
          </div>
          <button
            type="button"
            className="goal-stepper__btn"
            onClick={() => adjust(5)}
            aria-label={t('Augmenter l’objectif de 5 kilomètres')}
          >
            <Plus size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="goal-slider">
          <input
            type="range"
            min={SLIDER_MIN}
            max={SLIDER_MAX}
            step={5}
            value={sliderValue}
            onChange={(event) => setDraft(Number(event.target.value))}
            style={{ ['--fill' as string]: `${fillPercent}%` }}
            aria-label={t('Curseur de l’objectif hebdomadaire')}
          />
          <div className="goal-slider__scale" aria-hidden="true">
            <span>{SLIDER_MIN} km</span>
            <span>{SLIDER_MAX} km</span>
          </div>
        </div>

        <div className="goal-presets" role="group" aria-label={t('Objectifs rapides')}>
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`chip ${draft === preset ? 'is-active' : ''}`}
              onClick={() => setDraft(preset)}
              aria-pressed={draft === preset}
            >
              {preset} km
            </button>
          ))}
        </div>

        <div className="goal-form__hint">
          <Target size={16} aria-hidden="true" />
          <span>
            {t('À titre de repère, courir 40 km par semaine correspond à 4 sorties de 8 à 12 km.')}
          </span>
        </div>

        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            {t('Annuler')}
          </button>
          <button type="submit" className="btn btn--primary">
            {t('Enregistrer l’objectif')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
