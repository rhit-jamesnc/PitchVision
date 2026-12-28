import { useEffect, useState } from 'react';
import MatchForm from '../MatchForm/MatchForm.jsx';
import {
  FootageUploadDialog,
  FootageClipCard,
  FootagePlayerDialog
} from './Footage/FootageComponents.jsx';
import {
  addFootageClip,
  createFootageThumbnail,
  deleteFootageClip,
  getFootageClips,
  refreshFootageThumbnail,
  renameFootageClip,
  reorderFootageClips,
} from '../../../footageStorage.js';
import './MatchDetail.css';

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

export default function MatchDetailPage({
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
