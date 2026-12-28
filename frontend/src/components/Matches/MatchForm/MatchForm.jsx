import { useState } from 'react';
import './MatchForm.css';

export default function MatchForm({ initialMatch, onCancel, onSave, onDelete }) {
  const [opponent, setOpponent] = useState(() => initialMatch?.opponent ?? '');
  const [teamScore, setTeamScore] = useState(() => String(initialMatch?.teamScore ?? ''));
  const [opponentScore, setOpponentScore] = useState(() => String(initialMatch?.opponentScore ?? ''));
  const [date, setDate] = useState(() => (
    initialMatch ? initialMatch.dateTime.split('T')[0] : ''
  ));
  const [time, setTime] = useState(() => initialMatch?.dateTime.split('T')[1] ?? '');
  const [competition, setCompetition] = useState(() => initialMatch?.competition ?? '');
  const [location, setLocation] = useState(() => initialMatch?.location ?? '');
  const [teamColor, setTeamColor] = useState(() => initialMatch?.teamColor ?? '#b80000');
  const [opponentColor, setOpponentColor] = useState(() => initialMatch?.opponentColor ?? '#1d4ed8');
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [saveError, setSaveError] = useState('');

  const errors = {};
  if (!opponent.trim()) errors.opponent = 'Opponent is required.';
  if (!teamScore.trim()) {
    errors.teamScore = 'Your score is required.';
  } else if (!Number.isInteger(Number(teamScore)) || Number(teamScore) < 0) {
    errors.teamScore = 'Enter a valid score.';
  }
  if (!opponentScore.trim()) {
    errors.opponentScore = 'Opponent score is required.';
  } else if (!Number.isInteger(Number(opponentScore)) || Number(opponentScore) < 0) {
    errors.opponentScore = 'Enter a valid score.';
  }
  if (!location) errors.location = 'Location is required.';
  if (time && !date) errors.date = 'Date is required when a time is entered.';

  const showError = (field) => (submitted || touched[field]) && errors[field];
  const markTouched = (field) => () => {
    setTouched((previous) => ({ ...previous, [field]: true }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) return;

    const saved = onSave({
      id: initialMatch?.id ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      opponent: opponent.trim(),
      teamScore: Number(teamScore),
      opponentScore: Number(opponentScore),
      dateTime: date ? `${date}${time ? `T${time}` : ''}` : '',
      competition: competition.trim(),
      location,
      teamColor,
      opponentColor,
    });
    if (!saved) setSaveError('The match could not be saved. Please try again.');
  };

  const handleDelete = () => {
    if (!window.confirm(`Delete the match against ${initialMatch.opponent}? This cannot be undone.`)) return;
    if (!onDelete(initialMatch.id)) setSaveError('The match could not be deleted. Please try again.');
  };

  return (
    <section className="match-form-card" aria-labelledby="match-form-title">
      <div className="match-form-heading">
        <div>
          <h2 id="match-form-title">{initialMatch ? 'Edit Match Details' : 'New Match'}</h2>
          <p>Save the match details now. You can add footage later.</p>
        </div>
      </div>
      <form className="match-form" onSubmit={handleSubmit} noValidate>
        <div className="field-group">
          <label className="field-label" htmlFor="match-opponent">Opponent <span aria-hidden="true">*</span></label>
          <input
            id="match-opponent"
            className={`text-input ${showError('opponent') ? 'has-error' : ''}`}
            type="text"
            value={opponent}
            onChange={(event) => setOpponent(event.target.value)}
            onBlur={markTouched('opponent')}
            placeholder="e.g. Riverside FC"
            maxLength={100}
            required
            aria-invalid={Boolean(showError('opponent'))}
            aria-describedby={showError('opponent') ? 'match-opponent-error' : undefined}
          />
          {showError('opponent') && <span className="field-error" id="match-opponent-error">{errors.opponent}</span>}
        </div>
        <section className="match-form-section" aria-labelledby="match-details-title">
          <h3 className="match-form-section-title" id="match-details-title">Match Details</h3>
          <div className="match-detail-highlights">
            <div className="match-form-subsection">
              <h4 className="match-form-subsection-title">Final Score</h4>
              <div className="field-row">
                <div className="field-group">
                  <label className="field-label" htmlFor="match-team-score">Your score <span aria-hidden="true">*</span></label>
                  <input
                    id="match-team-score"
                    className={`text-input ${showError('teamScore') ? 'has-error' : ''}`}
                    type="number"
                    min="0"
                    step="1"
                    value={teamScore}
                    onChange={(event) => setTeamScore(event.target.value)}
                    onBlur={markTouched('teamScore')}
                    required
                    aria-invalid={Boolean(showError('teamScore'))}
                    aria-describedby={showError('teamScore') ? 'match-team-score-error' : undefined}
                  />
                  {showError('teamScore') && <span className="field-error" id="match-team-score-error">{errors.teamScore}</span>}
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="match-opponent-score">Opponent score <span aria-hidden="true">*</span></label>
                  <input
                    id="match-opponent-score"
                    className={`text-input ${showError('opponentScore') ? 'has-error' : ''}`}
                    type="number"
                    min="0"
                    step="1"
                    value={opponentScore}
                    onChange={(event) => setOpponentScore(event.target.value)}
                    onBlur={markTouched('opponentScore')}
                    required
                    aria-invalid={Boolean(showError('opponentScore'))}
                    aria-describedby={showError('opponentScore') ? 'match-opponent-score-error' : undefined}
                  />
                  {showError('opponentScore') && <span className="field-error" id="match-opponent-score-error">{errors.opponentScore}</span>}
                </div>
              </div>
            </div>
            <div className="match-form-subsection">
              <h4 className="match-form-subsection-title">Jersey Colors</h4>
              <div className="field-row">
                <div className="field-group">
                  <label className="field-label" htmlFor="match-team-color">Your team</label>
                  <div className="color-input-row">
                    <input
                      id="match-team-color"
                      className="color-input"
                      type="color"
                      value={teamColor}
                      onChange={(event) => setTeamColor(event.target.value)}
                      required
                    />
                    <span className="color-value">{teamColor.toUpperCase()}</span>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="match-opponent-color">Opponent</label>
                  <div className="color-input-row">
                    <input
                      id="match-opponent-color"
                      className="color-input"
                      type="color"
                      value={opponentColor}
                      onChange={(event) => setOpponentColor(event.target.value)}
                      required
                    />
                    <span className="color-value">{opponentColor.toUpperCase()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="field-row">
            <div className="field-group">
              <label className="field-label" htmlFor="match-location">Location <span aria-hidden="true">*</span></label>
              <select
                id="match-location"
                className={`text-input ${showError('location') ? 'has-error' : ''}`}
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                onBlur={markTouched('location')}
                required
                aria-invalid={Boolean(showError('location'))}
                aria-describedby={showError('location') ? 'match-location-error' : undefined}
              >
                <option value="" disabled>Select home or away</option>
                <option value="home">Home</option>
                <option value="away">Away</option>
              </select>
              {showError('location') && <span className="field-error" id="match-location-error">{errors.location}</span>}
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="match-competition">Competition <span className="field-optional">(optional)</span></label>
              <input
                id="match-competition"
                className="text-input"
                type="text"
                value={competition}
                onChange={(event) => setCompetition(event.target.value)}
                placeholder="e.g. League"
                maxLength={100}
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field-group">
              <label className="field-label" htmlFor="match-date">Date <span className="field-optional">(optional)</span></label>
              <input
                id="match-date"
                className={`text-input ${showError('date') ? 'has-error' : ''}`}
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                onBlur={markTouched('date')}
                aria-invalid={Boolean(showError('date'))}
                aria-describedby={showError('date') ? 'match-date-error' : undefined}
              />
              {showError('date') && <span className="field-error" id="match-date-error">{errors.date}</span>}
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="match-time">Time <span className="field-optional">(optional)</span></label>
              <input
                id="match-time"
                className="text-input"
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
              />
            </div>
          </div>
        </section>
        {saveError && <p className="field-error" role="alert">{saveError}</p>}
        <div className="match-form-actions">
          {initialMatch && (
            <button type="button" className="btn btn-danger" onClick={handleDelete}>
              Delete Match
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn-primary">
            {initialMatch ? 'Save Changes' : 'Create Match'}
          </button>
        </div>
      </form>
    </section>
  );
}
