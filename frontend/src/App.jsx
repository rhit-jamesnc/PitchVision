import { useCallback, useEffect, useRef, useState } from 'react';
import LandingPage from './components/LandingPage/LandingPage.jsx';
import SignUpPage from './components/SignUpPage/SignUpPage.jsx';
import LoginPage from './components/LoginPage/LoginPage.jsx';
import NotFoundPage from './components/NotFoundPage/NotFoundPage.jsx';
import {
  addFootageClip,
  createFootageThumbnail,
  deleteFootageClip,
  deleteFootageForMatch,
  getFootageClips,
  refreshFootageThumbnail,
  renameFootageClip,
  reorderFootageClips,
} from './footageStorage.js';

const NAV_ITEMS = [
  { id: 'home', path: '/home', label: 'Home' },
  { id: 'matches', path: '/matches', label: 'Matches' },
  { id: 'insights', path: '/insights', label: 'Insights' },
];

const APP_PATHS = {
  '/home': 'home',
  '/matches': 'matches',
  '/insights': 'insights',
};

const PAGE_TITLES = {
  '/': 'PitchVision',
  '/login': 'PitchVision | Log in',
  '/signup': 'PitchVision | Sign up',
  '/home': 'PitchVision | Home',
  '/matches': 'PitchVision | Matches',
  '/insights': 'PitchVision | Insights',
};

const MATCHES_STORAGE_KEY = 'pitchvision.matches';

function normalizePath(rawPath) {
  if (!rawPath || rawPath === '/') return '/';
  return rawPath.replace(/\/+$/, '') || '/';
}

function parseMatchDetailsPath(path) {
  const route = path.match(/^\/matches\/([^/]+)(?:\/(footage))?$/);
  return route ? { id: route[1], view: route[2] ?? 'analytics' } : null;
}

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

function MatchForm({ initialMatch, onCancel, onSave, onDelete }) {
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

function MatchList({ matches, onAnalyze, onEdit }) {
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

function FootageUploadDialog({ onClose, onAdd }) {
  const dialogRef = useRef(null);
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  const selectFile = (file) => {
    if (!file) return;
    const hasVideoExtension = /\.(mp4|mov|m4v|webm|avi|mkv)$/i.test(file.name);
    if (!file.type.startsWith('video/') && !hasVideoExtension) {
      setSelectedFile(null);
      setFileError('Choose a video file to add footage.');
      return;
    }
    setFileError('');
    setSelectedFile(file);
  };

  const handleFileInput = (event) => {
    selectFile(event.currentTarget.files[0]);
    event.currentTarget.value = '';
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    selectFile(event.dataTransfer.files[0]);
  };

  const handleAdd = async () => {
    if (!selectedFile) return;
    setIsAdding(true);
    setFileError('');
    try {
      await onAdd(selectedFile);
      closeDialog(true);
    } catch (error) {
      setFileError(error instanceof Error ? error.message : 'The footage could not be saved.');
      setIsAdding(false);
    }
  };

  const closeDialog = (afterAdd = false) => {
    if (isAdding && !afterAdd) return;
    onClose();
    if (dialogRef.current?.open) dialogRef.current.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="footage-upload-dialog"
      aria-labelledby="footage-upload-title"
      onCancel={(event) => {
        event.preventDefault();
        closeDialog();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) closeDialog();
      }}
    >
      <div className="footage-upload-content">
        <div className="footage-upload-heading">
          <div>
            <h2 id="footage-upload-title">Add Game Footage</h2>
            <p>Select a video file or drag it into the area below.</p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" aria-label="Close upload dialog" disabled={isAdding} onClick={closeDialog}>
            ×
          </button>
        </div>
        <input
          ref={fileInputRef}
          className="footage-upload-input"
          type="file"
          accept="video/*,.mp4,.mov,.m4v,.webm,.avi,.mkv"
          aria-label="Choose a video file"
          disabled={isAdding}
          onChange={handleFileInput}
        />
        <button
          type="button"
          className={`footage-upload-dropzone ${isDragging ? 'is-dragging' : ''}`}
          disabled={isAdding}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false);
          }}
          onDrop={handleDrop}
        >
          <span className="footage-upload-dropzone-title">Drop a video here</span>
          <span>or click to browse your files</span>
        </button>
        {fileError && <p className="footage-upload-error" role="alert">{fileError}</p>}
        {selectedFile && (
          <p className="footage-selected-file">
            <strong>{selectedFile.name}</strong>
            <span>{(selectedFile.size / (1024 * 1024)).toFixed(1)} MB</span>
          </p>
        )}
        <p className="footage-upload-note">
          Clips are saved locally in this browser.
        </p>
        <div className="footage-upload-actions">
          <button type="button" className="btn btn-secondary" disabled={isAdding} onClick={closeDialog}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" disabled={!selectedFile || isAdding} onClick={handleAdd}>
            {isAdding ? 'Adding...' : 'Add Footage'}
          </button>
        </div>
      </div>
    </dialog>
  );
}

function FootageClipCard({
  clip,
  position,
  isDragging,
  isDropTarget,
  onPlay,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
  onRename,
  onDelete,
}) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [editedName, setEditedName] = useState(clip.name);
  const [renameError, setRenameError] = useState('');

  useEffect(() => {
    setEditedName(clip.name);
    setIsRenaming(false);
  }, [clip.id, clip.name]);

  const handleRename = async (event) => {
    event.preventDefault();
    const name = editedName.trim();
    if (!name) {
      setRenameError('Enter a name for this clip.');
      return;
    }
    try {
      await onRename(clip.id, name);
      setRenameError('');
      setIsRenaming(false);
    } catch (error) {
      setRenameError(error instanceof Error ? error.message : 'The clip could not be renamed.');
    }
  };

  return (
    <article
      className={`footage-clip-card ${isDragging ? 'is-dragging' : ''} ${isDropTarget ? 'is-drop-target' : ''}`}
      onDragOver={(event) => onDragOver(event, clip.id)}
      onDragLeave={(event) => onDragLeave(event, clip.id)}
      onDrop={(event) => onDrop(event, clip.id)}
    >
      <button
        type="button"
        className="footage-clip-drag-handle"
        draggable={!isRenaming}
        aria-label={`Drag to reorder ${clip.name}`}
        title="Drag to reorder"
        onDragStart={(event) => onDragStart(event, clip.id)}
        onDragEnd={onDragEnd}
      >
        <span aria-hidden="true">⠿</span>
        <span>Clip {position + 1}</span>
      </button>
      <button
        type="button"
        className="footage-clip-preview-button"
        aria-label={`Play ${clip.name}`}
        onClick={() => onPlay(clip)}
      >
        {clip.thumbnail ? (
          <img className="footage-clip-thumbnail" src={clip.thumbnail} alt="" />
        ) : (
          <span className="footage-clip-thumbnail footage-clip-thumbnail-fallback">
            Video Preview
          </span>
        )}
        <span className="footage-clip-play-icon" aria-hidden="true">▶</span>
      </button>
      {isRenaming ? (
        <form className="footage-clip-rename-form" onSubmit={handleRename}>
          <label className="footage-clip-edit-label" htmlFor={`footage-clip-name-${clip.id}`}>
            Clip name
          </label>
          <input
            id={`footage-clip-name-${clip.id}`}
            className="text-input"
            type="text"
            value={editedName}
            maxLength={120}
            onChange={(event) => setEditedName(event.target.value)}
            autoFocus
          />
          {renameError && <p className="footage-upload-error" role="alert">{renameError}</p>}
          <div className="footage-clip-actions">
            <button type="submit" className="btn btn-primary btn-sm">Save Name</button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setEditedName(clip.name);
                setRenameError('');
                setIsRenaming(false);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <h3 className="footage-clip-name">{clip.name}</h3>
          <div className="footage-clip-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setIsRenaming(true)}
            >
              Rename
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(clip)}>
              Delete
            </button>
          </div>
        </>
      )}
    </article>
  );
}

function FootagePlayerDialog({ clip, onClose }) {
  const dialogRef = useRef(null);
  const videoRef = useRef(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [playbackError, setPlaybackError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    const url = URL.createObjectURL(clip.file);
    setVideoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [clip.file]);

  const skip = (seconds) => {
    const video = videoRef.current;
    if (!video) return;
    const duration = Number.isFinite(video.duration) ? video.duration : Infinity;
    video.currentTime = Math.max(0, Math.min(duration, video.currentTime + seconds));
  };

  return (
    <dialog
      ref={dialogRef}
      className="footage-player-dialog"
      aria-labelledby="footage-player-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="footage-player-content">
        <div className="footage-upload-heading">
          <div>
            <h2 id="footage-player-title">{clip.name}</h2>
            <p>Watch and scrub through this match clip.</p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" aria-label="Close video player" onClick={onClose}>
            ×
          </button>
        </div>
        <video
          ref={videoRef}
          className="footage-player-video"
          src={videoUrl || undefined}
          controls
          autoPlay
          playsInline
          preload="metadata"
          aria-label={`Video player for ${clip.name}`}
          onError={() => setPlaybackError('This video format could not be played in this browser.')}
        />
        <div className="footage-player-skip-controls" aria-label="Video skip controls">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => skip(-10)}>
            Rewind 10s
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => skip(10)}>
            Forward 10s
          </button>
        </div>
        {playbackError && <p className="footage-upload-error" role="alert">{playbackError}</p>}
      </div>
    </dialog>
  );
}

function MatchDetailPage({
  match,
  view,
  editing,
  onBack,
  onViewFootage,
  onBackToAnalysis,
  onEdit,
  onCancelEdit,
  onSave,
  onDelete,
}) {
  const isFootagePage = view === 'footage';
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [playingClip, setPlayingClip] = useState(null);
  const [clipSearch, setClipSearch] = useState('');
  const [clips, setClips] = useState([]);
  const [clipStatus, setClipStatus] = useState('loading');
  const [clipsError, setClipsError] = useState('');
  const [clipLoadVersion, setClipLoadVersion] = useState(0);
  const [draggedClipId, setDraggedClipId] = useState(null);
  const [dropTargetId, setDropTargetId] = useState(null);

  useEffect(() => {
    if (!isFootagePage) return undefined;
    let isCurrent = true;
    setClipStatus('loading');
    setClipsError('');
    getFootageClips(match.id)
      .then((savedClips) => {
        if (!isCurrent) return;
        setClips(savedClips);
        setClipStatus('ready');
        savedClips.reduce((refreshing, clip) => refreshing.then(async () => {
          if (!isCurrent) return;
          try {
            const refreshedClip = await refreshFootageThumbnail(match.id, clip);
            if (!isCurrent || refreshedClip === clip) return;
            setClips((currentClips) => currentClips.map((currentClip) => (
              currentClip.id === refreshedClip.id ? refreshedClip : currentClip
            )));
          } catch (error) {
            if (isCurrent) {
              setClipsError(error instanceof Error ? error.message : 'A footage preview could not be updated.');
            }
          }
        }), Promise.resolve());
      })
      .catch((error) => {
        if (!isCurrent) return;
        setClipsError(error instanceof Error ? error.message : 'Footage clips could not be loaded.');
        setClipStatus('error');
      });
    return () => {
      isCurrent = false;
    };
  }, [clipLoadVersion, isFootagePage, match.id]);

  const handleAddFootage = async (file) => {
    const thumbnail = await createFootageThumbnail(file);
    const newClip = await addFootageClip(match.id, file, thumbnail);
    setClips((previousClips) => [...previousClips, newClip]);
    setClipsError('');
  };

  const handleRenameFootage = async (clipId, name) => {
    const updatedClip = await renameFootageClip(match.id, clipId, name);
    setClips((previousClips) => previousClips.map((clip) => (
      clip.id === clipId ? updatedClip : clip
    )));
  };

  const handleDeleteFootage = async (clip) => {
    if (!window.confirm(`Permanently delete "${clip.name}"? This cannot be undone.`)) return;
    try {
      await deleteFootageClip(match.id, clip.id);
      setClips((previousClips) => previousClips
        .filter((savedClip) => savedClip.id !== clip.id)
        .map((savedClip, position) => ({ ...savedClip, position })));
      setClipsError('');
    } catch (error) {
      setClipsError(error instanceof Error ? error.message : 'The clip could not be deleted.');
    }
  };

  const handleClipDrop = async (sourceId, targetId) => {
    if (!sourceId || sourceId === targetId) return;
    const reorderedClips = [...clips];
    const sourceIndex = reorderedClips.findIndex((clip) => clip.id === sourceId);
    const targetIndex = reorderedClips.findIndex((clip) => clip.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0) return;
    const [movedClip] = reorderedClips.splice(sourceIndex, 1);
    reorderedClips.splice(targetIndex, 0, movedClip);
    const positionedClips = reorderedClips.map((clip, position) => ({ ...clip, position }));
    try {
      await reorderFootageClips(match.id, positionedClips.map((clip) => clip.id));
      setClips(positionedClips);
      setClipsError('');
    } catch (error) {
      setClipsError(error instanceof Error ? error.message : 'The clips could not be reordered.');
    }
  };

  const handleClipDragStart = (event, clipId) => {
    setDraggedClipId(clipId);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', clipId);
  };

  const handleClipDragOver = (event, clipId) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDropTargetId(clipId);
  };

  const handleClipDragEnd = () => {
    setDraggedClipId(null);
    setDropTargetId(null);
  };

  const handleClipDropEvent = (event, targetId) => {
    event.preventDefault();
    const sourceId = event.dataTransfer.getData('text/plain') || draggedClipId;
    handleClipDragEnd();
    void handleClipDrop(sourceId, targetId);
  };

  const normalizedClipSearch = clipSearch.trim().toLowerCase();
  const visibleClips = clips
    .map((clip, position) => ({ clip, position }))
    .filter(({ clip }) => clip.name.toLowerCase().includes(normalizedClipSearch));

  return (
    <>
      <nav className="match-breadcrumb" aria-label="Breadcrumb">
        <button type="button" onClick={onBack}>Matches</button>
        <span aria-hidden="true">/</span>
        {isFootagePage ? (
          <>
            <button type="button" onClick={onBackToAnalysis}>{match.opponent}</button>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Game Footage</span>
          </>
        ) : (
          <span aria-current="page">{match.opponent}</span>
        )}
      </nav>

      {isFootagePage ? (
        <>
          <section className="page-header">
            <div>
              <h1>Game Footage</h1>
              <p className="subtitle">View footage for {match.opponent}.</p>
            </div>
          </section>
          <section className="match-resource-card footage-page-card" aria-label="Game footage">
            {clipsError && clipStatus !== 'error' && (
              <p className="storage-error" role="alert">{clipsError}</p>
            )}
            {clipStatus === 'loading' && <p className="subtitle">Loading footage clips...</p>}
            {clipStatus === 'error' && (
              <div className="footage-load-error" role="alert">
                <p>{clipsError}</p>
                <button type="button" className="btn btn-secondary" onClick={() => setClipLoadVersion((version) => version + 1)}>
                  Try Again
                </button>
              </div>
            )}
            {clipStatus === 'ready' && clips.length > 0 && (
              <div className="footage-collection">
                <div className="footage-collection-heading">
                  <div>
                    <h2>Game Clips</h2>
                    <p>Drag clips to change their order.</p>
                  </div>
                  <div className="footage-collection-tools">
                    <input
                      type="search"
                      className="text-input footage-search-input"
                      aria-label="Search clips by name"
                      placeholder="Search clips by name"
                      value={clipSearch}
                      onChange={(event) => setClipSearch(event.target.value)}
                    />
                    <button type="button" className="btn btn-primary" onClick={() => setShowUploadDialog(true)}>
                      Add Footage
                    </button>
                  </div>
                </div>
                <div className="footage-clip-list">
                  {visibleClips.map(({ clip, position }) => (
                    <FootageClipCard
                      key={clip.id}
                      clip={clip}
                      position={position}
                      isDragging={draggedClipId === clip.id}
                      isDropTarget={dropTargetId === clip.id && draggedClipId !== clip.id}
                      onPlay={setPlayingClip}
                      onDragStart={handleClipDragStart}
                      onDragOver={handleClipDragOver}
                      onDragLeave={(event, clipId) => {
                        const relatedTarget = event.relatedTarget;
                        if (!(relatedTarget instanceof Node) || !event.currentTarget.contains(relatedTarget)) {
                          if (dropTargetId === clipId) setDropTargetId(null);
                        }
                      }}
                      onDrop={handleClipDropEvent}
                      onDragEnd={handleClipDragEnd}
                      onRename={handleRenameFootage}
                      onDelete={handleDeleteFootage}
                    />
                  ))}
                </div>
                {visibleClips.length === 0 && (
                  <p className="footage-search-empty" role="status">
                    No clips match “{clipSearch.trim()}”.
                  </p>
                )}
              </div>
            )}
            {clipStatus === 'ready' && clips.length === 0 && (
              <div className="footage-placeholder">
                <h2>No Footage Yet</h2>
                <p>Add video clips for this match. You can rename, reorder, and delete them later.</p>
                <button type="button" className="btn btn-primary" onClick={() => setShowUploadDialog(true)}>
                  Add Footage
                </button>
              </div>
            )}
          </section>
          {showUploadDialog && (
            <FootageUploadDialog
              onClose={() => setShowUploadDialog(false)}
              onAdd={handleAddFootage}
            />
          )}
          {playingClip && (
            <FootagePlayerDialog
              key={playingClip.id}
              clip={playingClip}
              onClose={() => setPlayingClip(null)}
            />
          )}
        </>
      ) : (
        <>
          <section className="page-header">
            <div>
              <h1 className="match-detail-title">{match.opponent}</h1>
              <p className="subtitle">Match details and game analytics.</p>
            </div>
            {!editing && (
              <div className="match-detail-actions">
                <button type="button" className="btn btn-secondary" onClick={onEdit}>
                  Edit Match Details
                </button>
                <button type="button" className="btn btn-primary" onClick={onViewFootage}>
                  View Footage
                </button>
              </div>
            )}
          </section>

          {editing && (
            <MatchForm
              key={match.id}
              initialMatch={match}
              onCancel={onCancelEdit}
              onSave={onSave}
              onDelete={onDelete}
            />
          )}

          <section className="match-detail-overview" aria-label="Match details">
            <div className="match-detail-result">
              <span className="summary-label">Final Score</span>
              <div className="match-score" aria-label={`Final score: ${match.teamScore} to ${match.opponentScore}`}>
                <span>{match.teamScore}</span>
                <span className="score-separator">-</span>
                <span>{match.opponentScore}</span>
              </div>
            </div>
            <dl className="match-detail-facts">
              <div>
                <dt>Location</dt>
                <dd>{match.location === 'away' ? 'Away' : 'Home'}</dd>
              </div>
              <div>
                <dt>Date and Time</dt>
                <dd>{match.dateTime ? formatMatchDateTime(match.dateTime) : 'Not set'}</dd>
              </div>
              <div>
                <dt>Competition</dt>
                <dd>{match.competition || 'Not set'}</dd>
              </div>
            </dl>
            <div className="match-colors" aria-label="Jersey colors">
              <span className="match-color">
                <span className="color-dot" style={{ backgroundColor: match.teamColor }} />
                Your team
              </span>
              <span className="match-color">
                <span className="color-dot" style={{ backgroundColor: match.opponentColor }} />
                {match.opponent}
              </span>
            </div>
          </section>

          {!editing && (
            <section className="match-resource-card match-analytics-card" aria-labelledby="game-analytics-title">
              <div className="section-heading-row">
                <h2 id="game-analytics-title">Game Analytics</h2>
              </div>
              <div className="analytics-metrics-grid">
                <article className="analytics-metric-card">
                  <span className="analytics-metric-label">Expected Goals (xG)</span>
                  <strong>0.00</strong>
                </article>
                <article className="analytics-metric-card">
                  <span className="analytics-metric-label">Expected Pass Completion (xPC)</span>
                  <strong>0%</strong>
                </article>
                <article className="analytics-metric-card">
                  <span className="analytics-metric-label">Decision Quality Score (DQS)</span>
                  <strong>0</strong>
                </article>
              </div>
              <p className="analytics-footnote">
                Analytics will populate after this match's footage is analyzed.
              </p>
            </section>
          )}
        </>
      )}
    </>
  );
}

export default function App() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));
  const [user, setUser] = useState(null);
  const [matches, setMatches] = useState([]);
  const [matchesLoaded, setMatchesLoaded] = useState(false);
  const [matchesError, setMatchesError] = useState('');
  const [showMatchForm, setShowMatchForm] = useState(false);
  const [editingMatchId, setEditingMatchId] = useState(null);

  const navigate = useCallback((to, { replace = false } = {}) => {
    const nextPath = normalizePath(to);
    if (window.location.pathname !== nextPath || window.location.hash) {
      const method = replace ? 'replaceState' : 'pushState';
      window.history[method](null, '', nextPath);
    }
    setPath(nextPath);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const matchRoute = parseMatchDetailsPath(path);
    const match = matchRoute ? matches.find((item) => item.id === matchRoute.id) : null;
    document.title = match
      ? `PitchVision | ${match.opponent}${matchRoute.view === 'footage' ? ' | Game Footage' : ''}`
      : PAGE_TITLES[path] ?? 'PitchVision | Page not found';
  }, [path, matches]);

  useEffect(() => {
    try {
      const savedMatches = window.localStorage.getItem(MATCHES_STORAGE_KEY);
      if (savedMatches) {
        const parsedMatches = JSON.parse(savedMatches);
        if (!Array.isArray(parsedMatches) || parsedMatches.some((match) => (
          !match
          || typeof match.id !== 'string'
          || typeof match.opponent !== 'string'
          || !match.opponent.trim()
          || !Number.isInteger(match.teamScore)
          || match.teamScore < 0
          || !Number.isInteger(match.opponentScore)
          || match.opponentScore < 0
          || typeof match.dateTime !== 'string'
          || typeof match.competition !== 'string'
        ))) {
          throw new Error('Saved matches have an invalid format.');
        }
        setMatches(parsedMatches.map((match) => ({
          ...match,
          location: match.location === 'away' ? 'away' : 'home',
          teamColor: /^#[0-9a-f]{6}$/i.test(match.teamColor ?? '') ? match.teamColor : '#b80000',
          opponentColor: /^#[0-9a-f]{6}$/i.test(match.opponentColor ?? '') ? match.opponentColor : '#1d4ed8',
        })));
      }
    } catch (error) {
      setMatchesError('Saved matches could not be loaded from this browser.');
    } finally {
      setMatchesLoaded(true);
    }
  }, []);

  const saveMatch = useCallback((match) => {
    const isExistingMatch = matches.some((existingMatch) => existingMatch.id === match.id);
    const updatedMatches = isExistingMatch
      ? matches.map((existingMatch) => existingMatch.id === match.id ? match : existingMatch)
      : [match, ...matches];
    try {
      window.localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(updatedMatches));
      setMatches(updatedMatches);
      setMatchesError('');
      setShowMatchForm(false);
      setEditingMatchId(null);
      return true;
    } catch (error) {
      setMatchesError('This match could not be saved in this browser. Check available storage and try again.');
      return false;
    }
  }, [matches]);

  const deleteMatch = useCallback((matchId) => {
    const updatedMatches = matches.filter((match) => match.id !== matchId);
    if (updatedMatches.length === matches.length) return false;
    try {
      window.localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(updatedMatches));
      setMatches(updatedMatches);
      setMatchesError('');
      setShowMatchForm(false);
      setEditingMatchId(null);
      void deleteFootageForMatch(matchId).catch((error) => {
        setMatchesError(error instanceof Error
          ? `The match was deleted, but its footage could not be cleared: ${error.message}`
          : 'The match was deleted, but its footage could not be cleared.');
      });
      if (parseMatchDetailsPath(path)) navigate('/matches');
      return true;
    } catch (error) {
      return false;
    }
  }, [matches, navigate, path]);

  const matchDetailsRoute = parseMatchDetailsPath(path);
  const matchDetailsId = matchDetailsRoute?.id ?? null;
  const activeMatch = matchDetailsId
    ? matches.find((match) => match.id === matchDetailsId)
    : null;
  const activeAppPage = matchDetailsId ? 'match-detail' : APP_PATHS[path];

  if (path === '/login') {
    return (
      <LoginPage
        onBack={() => navigate('/')}
        onSignUp={() => navigate('/signup')}
        onComplete={(account) => {
          setUser(account);
          navigate('/home');
        }}
      />
    );
  }

  if (path === '/signup') {
    return (
      <SignUpPage
        onBack={() => navigate('/')}
        onLogin={() => navigate('/login')}
        onComplete={(account) => {
          setUser(account);
          navigate('/home');
        }}
      />
    );
  }

  if (path === '/') {
    return (
      <LandingPage
        onLogin={() => navigate('/login')}
        onSignUp={() => navigate('/signup')}
      />
    );
  }

  if (!activeAppPage) {
    return (
      <NotFoundPage
        path={path}
        onGoHome={() => navigate(user ? '/home' : '/')}
        onGoBack={() => {
          if (window.history.length > 1) {
            window.history.back();
          } else {
            navigate(user ? '/home' : '/');
          }
        }}
      />
    );
  }

  if (matchDetailsId && matchesLoaded && !activeMatch) {
    return (
      <NotFoundPage
        path={path}
        onGoHome={() => navigate('/home')}
        onGoBack={() => navigate('/matches')}
      />
    );
  }

  const page = activeAppPage;
  const navPage = page === 'match-detail' ? 'matches' : page;
  const displayName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(' ')
    : 'Account';
  const greetingName = user?.firstName ? `, ${user.firstName}` : '';
  const initials = user
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || 'U'
    : 'U';
  const goalsScored = matches.reduce((total, match) => total + match.teamScore, 0);
  const goalsAllowed = matches.reduce((total, match) => total + match.opponentScore, 0);
  const goalDifferential = goalsScored - goalsAllowed;
  const wins = matches.filter((match) => match.teamScore > match.opponentScore).length;
  const draws = matches.filter((match) => match.teamScore === match.opponentScore).length;
  const losses = matches.filter((match) => match.teamScore < match.opponentScore).length;
  const matchesForList = matches.filter((match) => match.id !== editingMatchId);
  const openMatchDetails = (match) => {
    setShowMatchForm(false);
    setEditingMatchId(null);
    navigate(`/matches/${match.id}`);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <button
          type="button"
          className="brand"
          onClick={() => navigate('/home')}
          aria-label="PitchVision Home"
        >
          <img
            src="/PitchVisionLogo.png"
            alt="PitchVision"
            className="brand-logo"
          />
        </button>

        <nav className="top-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${navPage === item.id ? 'active' : ''}`}
              aria-current={navPage === item.id ? 'page' : undefined}
              onClick={() => navigate(item.path)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="auth-actions">
          <div className="profile-chip" aria-label="Signed-in account">
            <span className="avatar" aria-hidden="true">{initials}</span>
            <span className="profile-name">{displayName}</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setUser(null);
              navigate('/');
            }}
          >
            Log out
          </button>
        </div>
      </header>

      <main className={`page-main ${page === 'home' ? 'home-page-main' : ''}`}>
        {page === 'home' && (
          <>
            <section className="page-header">
              <div>
                <h1>Welcome to PitchVision{greetingName}</h1>
                <p className="subtitle">
                  Your match activity and season snapshot.
                </p>
              </div>
            </section>

            {!matchesLoaded && <p className="subtitle">Loading matches...</p>}
            {matchesError && <p className="storage-error" role="alert">{matchesError}</p>}
            {matchesLoaded && (
              <>
                <section className="season-summary" aria-label="Season summary">
                  <article className="summary-card summary-card-wide">
                    <span className="summary-label">Matches</span>
                    <strong>{matches.length}</strong>
                  </article>
                  <article className="summary-card summary-card-wide">
                    <span className="summary-label">Record</span>
                    <strong>
                      {wins}
                      <span className="summary-separator">-</span>
                      {draws}
                      <span className="summary-separator">-</span>
                      {losses}
                    </strong>
                    <span className="summary-caption">W - D - L</span>
                  </article>
                  <article className="summary-card summary-goal-card">
                    <span className="summary-label">Goals Scored</span>
                    <strong>{goalsScored}</strong>
                  </article>
                  <article className="summary-card summary-goal-card">
                    <span className="summary-label">Goals Allowed</span>
                    <strong>{goalsAllowed}</strong>
                  </article>
                  <article className="summary-card summary-goal-card">
                    <span className="summary-label">Goal Differential</span>
                    <strong>{goalDifferential > 0 ? `+${goalDifferential}` : goalDifferential}</strong>
                    <span className="summary-caption">Scored - Allowed</span>
                  </article>
                </section>
                <section className="home-recent-section" aria-labelledby="recent-matches-title">
                  <div className="section-heading-row">
                    <div>
                      <h2 id="recent-matches-title">Recent matches</h2>
                      <p className="subtitle">Your latest match results.</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => navigate('/matches')}
                    >
                      View all matches
                    </button>
                  </div>
                  {matches.length > 0 ? (
                    <MatchList matches={matches.slice(0, 3)} onAnalyze={openMatchDetails} />
                  ) : (
                    <section className="empty-state" aria-label="No matches yet">
                      <div className="empty-card">
                        <h2>Your season starts here</h2>
                        <p>Create your first match to start tracking results and team performance.</p>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => {
                            setEditingMatchId(null);
                            setShowMatchForm(true);
                            navigate('/matches');
                          }}
                        >
                          + Create Your First Match
                        </button>
                      </div>
                    </section>
                  )}
                </section>
              </>
            )}
          </>
        )}

        {page === 'matches' && (
          <>
            <section className="page-header">
              <div>
                <h1>Matches</h1>
                <p className="subtitle">
                  Keep match details and video clips together for each game.
                </p>
              </div>
              {!showMatchForm && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setEditingMatchId(null);
                    setShowMatchForm(true);
                  }}
                >
                  + New Match
                </button>
              )}
            </section>

            {matchesError && <p className="storage-error" role="alert">{matchesError}</p>}
            {showMatchForm && (
              <MatchForm
                key={editingMatchId ?? 'new'}
                initialMatch={matches.find((match) => match.id === editingMatchId)}
                onCancel={() => {
                  setShowMatchForm(false);
                  setEditingMatchId(null);
                }}
                onSave={saveMatch}
                onDelete={deleteMatch}
              />
            )}
            {!matchesLoaded && <p className="subtitle">Loading matches…</p>}
            {matchesLoaded && matchesForList.length > 0
              ? (
                <MatchList
                  matches={matchesForList}
                  onAnalyze={!showMatchForm ? openMatchDetails : undefined}
                  onEdit={!showMatchForm ? (match) => {
                    setEditingMatchId(match.id);
                    setShowMatchForm(true);
                  } : undefined}
                />
              )
              : matchesLoaded && matches.length === 0 && !showMatchForm && (
                <section className="empty-state" aria-label="No matches yet">
                  <div className="empty-card">
                    <h2>No matches yet</h2>
                    <p>Use the New Match button above to add your first result.</p>
                  </div>
                </section>
              )}
          </>
        )}

        {page === 'match-detail' && (
          activeMatch
            ? (
              <MatchDetailPage
                key={activeMatch.id}
                match={activeMatch}
                view={matchDetailsRoute.view}
                editing={showMatchForm && editingMatchId === activeMatch.id}
                onBack={() => {
                  setShowMatchForm(false);
                  setEditingMatchId(null);
                  navigate('/matches');
                }}
                onViewFootage={() => navigate(`/matches/${activeMatch.id}/footage`)}
                onBackToAnalysis={() => navigate(`/matches/${activeMatch.id}`)}
                onEdit={() => {
                  setEditingMatchId(activeMatch.id);
                  setShowMatchForm(true);
                }}
                onCancelEdit={() => {
                  setShowMatchForm(false);
                  setEditingMatchId(null);
                }}
                onSave={saveMatch}
                onDelete={deleteMatch}
              />
            )
            : <p className="subtitle">Loading match...</p>
        )}

        {page === 'insights' && (
          <>
            <section className="page-header">
              <div>
                <h1>Insights</h1>
                <p className="subtitle">
                  Team and player trends generated from your analyzed matches.
                </p>
              </div>
            </section>

            <section className="empty-state" aria-label="No insights yet">
              <div className="empty-card">
                <div className="empty-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    width="28"
                    height="28"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="18" y1="20" x2="18" y2="10" />
                    <line x1="12" y1="20" x2="12" y2="4" />
                    <line x1="6" y1="20" x2="6" y2="14" />
                  </svg>
                </div>
                <h2>No insights yet</h2>
                <p>
                  Analyze your first match to start unlocking performance trends and
                  decision-making highlights.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => navigate('/home')}
                >
                  Back to Home
                </button>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
