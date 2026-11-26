import React, { useEffect, useState } from 'react'
import { RecentFolder, getRecentFolders, removeRecentFolder } from '../utils/recentFolders'

// The folder's own name, shown above its full path
const folderName = (folder: string): string => folder.split(/[\\/]/).filter(Boolean).pop() ?? folder

/** The first screen: pick a library folder, or reopen a recent one
 *  @param onFolderSelected What to do with the chosen folder
 *  @returns The screen
 */
function StartScreen({
	onFolderSelected
}: {
	onFolderSelected: (folder: string) => void
}): React.ReactElement {
	const [selectedFolder, setSelectedFolder] = useState<string | null>(null)
	const [recentFolders, setRecentFolders] = useState<RecentFolder[]>(getRecentFolders)
	// Whether each recent folder is available; missing while it is being checked
	const [availability, setAvailability] = useState<Record<string, boolean>>({})
	const [version, setVersion] = useState<string | null>(null)

	useEffect(() => {
		let cancelled = false
		void Promise.all(
			getRecentFolders().map(
				async (recent) => [recent.folder, await window.api.folderExists(recent.folder)] as const
			)
		).then((entries) => {
			if (!cancelled) setAvailability(Object.fromEntries(entries))
		})
		void window.api.getAppVersion().then(({ version, isPackaged }) => {
			if (!cancelled) setVersion(isPackaged ? version : `${version} (dev)`)
		})
		return () => {
			cancelled = true
		}
	}, [])

	// Opens a recent folder straight away; if it is not available, marks it (clicking again re-checks)
	const openRecent = async (recent: RecentFolder): Promise<void> => {
		const available = await window.api.useFolder(recent.folder)
		setAvailability((prev) => ({ ...prev, [recent.folder]: available }))
		if (available) onFolderSelected(recent.folder)
	}

	const forgetRecent = (recent: RecentFolder): void => {
		removeRecentFolder(recent.folder)
		setRecentFolders(getRecentFolders())
	}

	const handleSelectFolder = async (): Promise<void> => {
		const folder = await window.api.selectFolder()
		if (folder) {
			setSelectedFolder(folder)
		}
	}

	const handleContinue = (): void => {
		if (selectedFolder) {
			onFolderSelected(selectedFolder)
		}
	}

	return (
		<div
			style={{
				height: '100vh',
				display: 'flex',
				flexDirection: 'column',
				// "safe": when the content is taller than the window, its top stays reachable
				justifyContent: 'safe center',
				alignItems: 'center',
				fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
				backgroundColor: 'var(--color-background)',
				padding: '40px',
				position: 'relative',
				boxSizing: 'border-box',
				overflowY: 'auto'
			}}
		>
			<h1 style={{ color: 'var(--color-text)', marginBottom: '40px', fontSize: '2rem' }}>
				VidBase
			</h1>

			{/* Folder Selection */}
			<div
				style={{
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					gap: '20px',
					minWidth: '400px'
				}}
			>
				<button
					onClick={handleSelectFolder}
					style={{
						padding: '12px 24px',
						fontSize: '1rem',
						backgroundColor: 'var(--color-background-soft)',
						color: 'var(--color-text)',
						border: '1px solid var(--color-background-mute)',
						borderRadius: '6px',
						cursor: 'pointer',
						width: '100%'
					}}
				>
					📂 Select Folder
				</button>
				{selectedFolder && (
					<div
						style={{
							padding: '12px',
							backgroundColor: 'var(--color-background-soft)',
							borderRadius: '6px',
							width: '100%',
							textAlign: 'center',
							color: 'var(--color-text)',
							fontSize: '0.9rem',
							wordBreak: 'break-all'
						}}
					>
						{selectedFolder}
					</div>
				)}
				{selectedFolder && (
					<button
						onClick={handleContinue}
						style={{
							padding: '12px 24px',
							fontSize: '1rem',
							backgroundColor: 'var(--color-primary)',
							color: 'white',
							border: 'none',
							borderRadius: '6px',
							cursor: 'pointer',
							fontWeight: 600,
							width: '100%'
						}}
					>
						Continue
					</button>
				)}
			</div>

			{/* Recent folders */}
			{recentFolders.length > 0 && (
				<div style={{ marginTop: '40px', width: '100%', maxWidth: '560px' }}>
					<h2
						style={{ fontSize: '1rem', color: 'var(--color-text-mute)', margin: '0 0 10px' }}
					>
						Recent
					</h2>
					<div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
						{recentFolders.map((recent) => {
							const unavailable = availability[recent.folder] === false
							return (
								<div
									key={recent.folder}
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '10px',
										padding: '10px 12px',
										backgroundColor: 'var(--color-background-soft)',
										border: '1px solid var(--color-background-mute)',
										borderRadius: '6px',
										opacity: unavailable ? 0.7 : 1
									}}
								>
									<button
										onClick={() => void openRecent(recent)}
										title={recent.folder}
										style={{
											flex: 1,
											minWidth: 0,
											textAlign: 'left',
											background: 'transparent',
											border: 'none',
											padding: 0,
											cursor: 'pointer',
											color: 'var(--color-text)'
										}}
									>
										<div>
											<strong>{folderName(recent.folder)}</strong>
										</div>
										<div
											style={{
												fontSize: '0.8rem',
												color: 'var(--color-text-mute)',
												overflow: 'hidden',
												textOverflow: 'ellipsis',
												whiteSpace: 'nowrap'
											}}
										>
											{recent.folder}
										</div>
										{unavailable && (
											<div
												style={{
													fontSize: '0.8rem',
													color: 'var(--color-danger)',
													marginTop: '4px'
												}}
											>
												Not available: connect the drive or mount the VeraCrypt vault,
												then click again.
											</div>
										)}
									</button>
									<button
										onClick={() => forgetRecent(recent)}
										aria-label="Remove from recent"
										title="Remove from recent"
										style={{
											background: 'transparent',
											border: 'none',
											cursor: 'pointer',
											color: 'var(--color-text-mute)',
											fontSize: '1.1rem'
										}}
									>
										×
									</button>
								</div>
							)
						})}
					</div>
				</div>
			)}

			{version && (
				<div
					style={{
						position: 'absolute',
						bottom: '12px',
						right: '16px',
						fontSize: '0.8rem',
						color: 'var(--color-text-mute)'
					}}
				>
					VidBase {version}
				</div>
			)}
		</div>
	)
}

export default StartScreen
