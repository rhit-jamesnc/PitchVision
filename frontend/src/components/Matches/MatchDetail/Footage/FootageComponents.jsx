import { useEffect, useRef, useState } from 'react';
import './Footage.css';

export function FootageUploadDialog({ onClose, onAdd }) {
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

export function FootageClipCard({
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

export function FootagePlayerDialog({ clip, onClose }) {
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
