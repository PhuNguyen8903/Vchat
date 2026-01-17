import { useEffect, useRef, useState } from "react";
import * as signalR from "@microsoft/signalr";

export function useChatHub(token) {
  const [chatList, setChatList] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  const connectionRef = useRef(null);
  const selectedChatRef = useRef(null);
  const userId = parseInt(localStorage.getItem("userId"));


  const createConversation = async (partnerId) => {
  try {
    console.log("Creating new conversation with partner:", partnerId);

    const res = await fetch(
      `https://localhost:7147/api/chat/createchat?partnerId=${partnerId}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (!res.ok) {
      console.error("Create conversation failed:", res.status);
      alert("Không thể tạo cuộc trò chuyện!");
      return null;
    }
    const conv = await res.json();
    setChatList((prev) => {
      const exists = prev.some((c) => c.id === conv.id);

      if (exists) {
        const updated = prev.map((c) => 
          c.id === conv.id ? conv : c
        );

        return updated.sort(
          (a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt)
        );
      }
      const updated = [...prev, conv];
      return updated.sort(
        (a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt)
      );
    });
    return conv;
  } catch (err) {
    console.error("Create conversation error:", err);
    return null;
  }
};


  useEffect(() => {
    selectedChatRef.current = selectedChat;
  }, [selectedChat]);


  useEffect(() => {
    if (!token) return;

    fetch("https://localhost:7147/api/chat/getconservation", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error("Failed to load conversations");
        return res.json();
      })
      .then(data => {
        setChatList(data);
      })
      .catch(err => console.error("Conversation error:", err));

  }, [token]);

  useEffect(() => {
    if (!token) {
      return;
    }
    if (connectionRef.current) {
        return; 
    }
    const conn = new signalR.HubConnectionBuilder()
      .withUrl("https://localhost:7147/ChatHub", {
        accessTokenFactory: () => token,
        skipNegotiation: false,
        transport: signalR.HttpTransportType.WebSockets | 
                   signalR.HttpTransportType.ServerSentEvents | 
                   signalR.HttpTransportType.LongPolling
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Information)
      .build();

    connectionRef.current = conn;


    conn.onreconnecting((error) => {
      console.log(" Reconnecting...", error);
      setIsConnected(false);
    });

    conn.onreconnected((connectionId) => {
      console.log(" Reconnected:", connectionId);
      setIsConnected(true);
    });

    conn.onclose((error) => {
      console.log(" Connection closed:", error);
      setIsConnected(false);
    });


    conn.start()
      .then(() => {
        setIsConnected(true);
      })
      .catch(err => {
        console.error(" SignalR connection failed:", err);
        setIsConnected(false);
      });
      conn.on("messageReceived", (msg) => {
      setMessages(prev => {
        if (msg.conversationId !== selectedChatRef.current) {
          console.log(` Message for conv ${msg.conversationId}, currently viewing ${selectedChatRef.current}`);
          return prev;
        }


        if (prev.some(m => m.id === msg.id)) {
          console.log(" Duplicate message");
          return prev;
        }

        return [...prev, msg];
      });


      setChatList(prevList => {
        return prevList.map(c =>
          c.id === msg.conversationId
            ? {
                ...c,
                lastMessage: msg.content,
                lastMessageAt: msg.sentAt
              }
            : c
        );
      });
    });


    conn.on("typing", (data) => {
      console.log(" Typing:", data);
      window.dispatchEvent(
        new CustomEvent("signalR-typing", { detail: data })
      );
    });

    conn.on("conversationUpdated", (data) => {
      setChatList(prev =>
        prev.map(c =>
          c.id === data.conversationId
            ? {
                ...c,
                lastMessage: data.lastMessage,
                lastMessageAt: data.lastMessageAt
              }
            : c
        )
      );
    });

    conn.on("messageSeen", (data) => {
      console.log(" Message seen:", data);
      setMessages(prev =>
        prev.map(m =>
          m.conversationId === data.conversationId && m.isMine
            ? { ...m, isSeen: true }
            : m
        )
      );
    });


    conn.on("error", (error) => {
      console.error(" Server error:", error);
      alert(`Lỗi: ${error.message || error}`);
    });


    return () => {
      if (connectionRef.current && 
        connectionRef.current.state === signalR.HubConnectionState.Connected) {
        console.log(" Stopping SignalR");
        connectionRef.current.stop();
      }
    };
  }, [token]);


  const fetchMessages = async (conversationId) => {
    try {
      const res = await fetch(
        `https://localhost:7147/api/chat/getmessages/${conversationId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!res.ok) {
        console.error("Failed to fetch messages:", res.status);
        return [];
      }
      const data = await res.json();
      return data;
    } catch (err) {
      console.error(" Fetch messages error:", err);
      return [];
    }
  };


  const selectChat = async (conversationId) => {
    setSelectedChat(conversationId);
    const msgs = await fetchMessages(conversationId);
    setMessages(
      msgs.map(m => ({
        ...m,
        isMine: m.senderId === userId
      }))
    );


    if (connectionRef.current?.state === signalR.HubConnectionState.Connected) {
      try {
        await connectionRef.current.invoke("MarkAsRead", conversationId);
      } catch (err) {
        console.error("Mark as read error:", err);
      }
    }
  };


  const sendMessage = async (content) => {
    if (!selectedChat || !connectionRef.current) {
      console.error(" Cannot send: no chat or connection");
      alert("Không thể gửi tin nhắn!");
      return;
    }
    if (!content.trim()) {
      console.error(" Empty message");
      return;
    }
    if (connectionRef.current.state !== signalR.HubConnectionState.Connected) {
      console.error(" Not connected");
      alert("Mất kết nối. Vui lòng thử lại!");
      return;
    }

    try {
      console.log(" Sending message:", content.substring(0, 50) + "...");
      await connectionRef.current.invoke(
        "SendMessage",
        selectedChat,
        content
      );
    } catch (err) {
      console.error("Send error:", err);
      alert("Không thể gửi tin nhắn. Vui lòng thử lại!");
    }
  };


  const sendTyping = () => {
    if (!selectedChat || !connectionRef.current) return;

    if (connectionRef.current.state !== signalR.HubConnectionState.Connected) {
      return;
    }

    connectionRef.current.invoke("Typing", selectedChat)
      .catch(err => console.error("Typing error:", err));
  };


  const deleteConversation = async (conversationId) => {
    try {
      const res = await fetch(
        `https://localhost:7147/api/chat/deleteconversation/${conversationId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!res.ok) {
        console.error("Delete failed:", res.status);
        alert("Không thể xóa cuộc trò chuyện!");
        return false;
      }
      setChatList(prev => prev.filter(c => c.id !== conversationId));
      
      if (selectedChat === conversationId) {
        setSelectedChat(null);
        setMessages([]);
      }

      alert("Đã xóa cuộc trò chuyện!");
      return true;
    } catch (err) {
      console.error(" Delete error:", err);
      alert("Lỗi khi xóa!");
      return false;
    }
  };

  return {
    chatList,
    messages,
    selectedChat,
    selectChat,
    sendMessage,
    sendTyping,
    createConversation,
    deleteConversation,
    connection: connectionRef.current,
    isConnected
  };
}