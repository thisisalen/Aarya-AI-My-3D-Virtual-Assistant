import { createContext, useContext, useEffect, useState } from "react";

const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:3002";

const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState();
  const [loading, setLoading] = useState(false);
  const [cameraZoomed, setCameraZoomed] = useState(true);
  const [outfit, setOutfit] = useState("default"); // New state for outfit
  const onMessagePlayed = () => {
    setMessages((messages) => messages.slice(1));
  };

  const chat = async (message) => {
    setLoading(true);

    try {
      const data = await fetch(`${backendUrl}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message }),
      });

      // --- Critical Check Added ---
      if (!data.ok) {
        // If status is not 200-299, throw an error
        const errorText = await data.text();
        throw new Error(`Backend Error: ${data.status} - ${errorText}`);
      }
      // --- End Critical Check ---

      const resp = (await data.json()).messages;
      setMessages((messages) => [...messages, ...resp]);

    } catch (e) {
      // Catch any network errors, JSON parsing errors, or the error thrown above
      console.error("Chat API call failed:", e);
      // Optional: Add a system message to the chat so the user knows something went wrong
      setMessages((messages) => [
        ...messages,
        {
          text: "I'm sorry, I couldn't connect to the AI service. Please check the backend server.",
          sender: "system"
        }
      ]);
    } finally {
      // This line is guaranteed to run, whether successful or failed
      setLoading(false);
    }
  };

  useEffect(() => {
    // ... rest of your useEffect remains the same ...
    if (messages.length > 0) {
      setMessage(messages[0]);
    } else {
      setMessage(null);
    }
  }, [messages]);

  return (
    // ... rest of your context provider remains the same ...
    <ChatContext.Provider
      value={{
        chat,
        message,
        onMessagePlayed,
        loading,
        cameraZoomed,
        setCameraZoomed,
        outfit,
        setOutfit,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
};