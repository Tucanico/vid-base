import React, { useState } from 'react'
import StartScreen from './components/StartScreen'
import VideoModeView from './components/VideoMode/VideoModeView'

/** --- MAIN APP COMPONENT ---
 *  The root component of the application. It shows the start screen, then the library view of the
 *  chosen folder, which owns its state and its interactions with the main process
 */
function App(): React.ReactElement {
	// The folder picked on the start screen (fixed for the rest of the session)
	const [folder, setFolder] = useState<string | null>(null)

	if (!folder) {
		return <StartScreen onFolderSelected={setFolder} />
	}

	return <VideoModeView initialFolder={folder} />
}

export default App
