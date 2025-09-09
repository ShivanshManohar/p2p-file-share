# P2P File Share (WebRTC DataChannel + WebSocket Signaling)

A **peer-to-peer file-sharing** web application built with **Node.js**, **Express**, **WebSockets**, and **WebRTC DataChannels** for direct browser-to-browser file transfers. Styled with **Tailwind CSS** and a modern, responsive UI.

## Features

- **Direct file transfer** between browsers using WebRTC DataChannels (no file uploaded to server)
- Real-time signaling over WebSockets
- Large file support with chunking and progress indicators
- Generate and share unique room links or codes for easy connection
- Responsive, clean UI with gradient wallpaper and fixed title bar
- No central file storage: server handles only signaling and frontend delivery  

## Tech Stack

- Backend: Node.js, Express, ws (WebSocket server)
- Frontend: HTML, Tailwind CSS, JavaScript (WebRTC)
- Communication: WebSockets for signaling, WebRTC DataChannels for file transfer

## Getting Started

### Prerequisites

- Node.js (v14+ recommended)
- Modern web browser with WebRTC support

### Installation
1. Clone this repository: git clone https://github.com/ShivanshManohar/p2p-file-share.git
cd p2p-file-share


2. Install dependencies:


3. Start the server:



4. Open [http://localhost:3000](http://localhost:3000) in two browser tabs or devices.
<img width="459" height="650" alt="image" src="https://github.com/user-attachments/assets/e8e70b02-23ae-4dc6-92c3-cecec5fa26b2" />
<img width="1365" height="651" alt="image" src="https://github.com/user-attachments/assets/580296db-e037-4e35-9a0e-9a59f5a865dd" />
<img width="1365" height="652" alt="image" src="https://github.com/user-attachments/assets/462b1ecf-ec3d-45d4-a4bb-745bf4f7dc39" />
<img width="1365" height="767" alt="image" src="https://github.com/user-attachments/assets/af4a0049-f992-427e-9c67-86ad1fb07c7d" />



### Usage

- On the sender tab, select a file and click **Generate Link**.
- Share the generated link or code with the receiver.
- On the receiver tab, paste the link or code and click **Connect & Download**.
- Watch progress bars and download the file once transfer completes.


**Author:** Shivansh Manohar | [GitHub Profile](https://github.com/ShivanshManohar)


Enjoy — transfer files peer-to-peer with no central storage! 🚀

