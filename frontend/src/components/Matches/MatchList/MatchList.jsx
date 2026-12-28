import './MatchList.css';

function formatMatchDateTime(dateTime) {
  const [date, time] = dateTime.split('T');
  const parsedDate = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsedDate.getTime())) return dateTime;

  const formattedDate = parsedDate.toLocaleDateString();
  if (!time) return formattedDate;

  const parsedTime = new Date(`${date}T${time}`);
  if (Number.isNaN(parsedTime.getTime())) return formattedDate;

  return `${formattedDate} at ${parsedTime.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })}`;
}

export default function MatchList({ matches, onAnalyze, onEdit }) {
  return (
    <section className="match-list" aria-label="Your matches">
      {matches.map((match) => (
        <article className="match-card" key={match.id}>
          <div>
            <h2>{match.opponent}</h2>
            <p className="match-meta">
              {match.dateTime
                ? formatMatchDateTime(match.dateTime)
                : 'Date and time not set'}
              {match.competition && ` · ${match.competition}`}
              {` · ${match.location === 'away' ? 'Away' : 'Home'}`}
            </p>
            <div className="match-colors" aria-label="Team primary colors">
              <span className="match-color">
                <span className="color-dot" style={{ backgroundColor: match.teamColor }} />
                Your team
              </span>
              <span className="match-color">
                <span className="color-dot" style={{ backgroundColor: match.opponentColor }} />
                {match.opponent}
              </span>
            </div>
          </div>
          <div className="match-card-actions">
            <div className="match-score" aria-label={`Final score: ${match.teamScore} to ${match.opponentScore}`}>
              <span>{match.teamScore}</span>
              <span className="score-separator">-</span>
              <span>{match.opponentScore}</span>
            </div>
            {onAnalyze && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                aria-label={`Analyze ${match.opponent} match`}
                onClick={() => onAnalyze(match)}
              >
                Analyze
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-label={`Edit ${match.opponent} match details`}
                onClick={() => onEdit(match)}
              >
                Edit
              </button>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
