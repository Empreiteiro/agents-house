export const translations = {
  en: {
    // App title and descriptions
    appTitle: "Langflow Support Agent",
    appDescription: "Continue your conversation or start a new one",
    
    // Example questions
    exampleQuestions: [
      "How do I install Langflow?",
      "How can I create a custom component?",
      "Are there any reported issues with the Google AI/Gemini component?",
      "How do I install custom packages on my Langflow Desktop on Windows?",
    ],
    
    // Chat interface
    sendMessage: "Send a message...",
    send: "Send",
    thinking: "Thinking...",
    
    // Theme toggle
    theme: "Theme",
    lightTheme: "Light theme",
    darkTheme: "Dark theme", 
    systemTheme: "System theme",
    
    // Sidebar
    supportAgent: "Support Agent",
    chat: "Chat",
    searchChatHistory: "Search chat history",
    exportChatHistory: "Export chat history",
    newChat: "New chat",
    messages: "messages",
    today: "Today",
    yesterday: "Yesterday",
    daysAgo: "d ago",
    deleteConfirm: "Are you sure you want to delete this conversation? This action cannot be undone.",
    deleteSession: "Delete Session",
    builtWithLangflow: "Built with Langflow",
    errorDeleting: "Error deleting conversation. Please try again.",
    errorExporting: "Error exporting history. Please try again.",
    
    // Feedback form
    ratingPoor: "Poor",
    ratingAverage: "Average",
    ratingGood: "Good",
    selectRating: "Please select a rating from 1 to 3 stars.",
    errorSavingFeedback: "Error saving feedback. Please try again.",
    thankYouFeedback: "Thank you for your feedback!",
    ratingHelps: "Your rating helps us improve.",
    howWasExperience: "How was your experience?",
    rateConversation: "Rate this conversation",
    feedbackOptional: "Feedback (optional)",
    feedbackPlaceholder: "Share your experience or suggestions...",
    characters: "characters",
    submitting: "Submitting...",
    submitRating: "Submit Rating"
  },
  
  pt: {
    // App title and descriptions
    appTitle: "Agente de Suporte Langflow",
    appDescription: "Continue sua conversa ou inicie uma nova",
    
    // Example questions
    exampleQuestions: [
      "Como instalo o Langflow?",
      "Como posso criar um componente personalizado?",
      "Existem problemas relatados com o componente Google AI/Gemini?",
      "Como instalo pacotes personalizados no meu Langflow Desktop no Windows?",
    ],
    
    // Chat interface
    sendMessage: "Envie uma mensagem...",
    send: "Enviar",
    thinking: "Pensando...",
    
    // Theme toggle
    theme: "Tema",
    lightTheme: "Tema claro",
    darkTheme: "Tema escuro",
    systemTheme: "Tema do sistema",
    
    // Sidebar
    supportAgent: "Agente de Suporte",
    chat: "Chat",
    searchChatHistory: "Buscar histórico do chat",
    exportChatHistory: "Exportar histórico do chat",
    newChat: "Novo chat",
    messages: "mensagens",
    today: "Hoje",
    yesterday: "Ontem",
    daysAgo: "d atrás",
    deleteConfirm: "Tem certeza de que deseja excluir esta conversa? Esta ação não pode ser desfeita.",
    deleteSession: "Excluir Sessão",
    builtWithLangflow: "Criado com Langflow",
    errorDeleting: "Erro ao excluir conversa. Tente novamente.",
    errorExporting: "Erro ao exportar histórico. Tente novamente.",
    
    // Feedback form
    ratingPoor: "Ruim",
    ratingAverage: "Regular",
    ratingGood: "Bom",
    selectRating: "Por favor, selecione uma avaliação de 1 a 3 estrelas.",
    errorSavingFeedback: "Erro ao salvar feedback. Tente novamente.",
    thankYouFeedback: "Obrigado pelo seu feedback!",
    ratingHelps: "Sua avaliação nos ajuda a melhorar.",
    howWasExperience: "Como foi sua experiência?",
    rateConversation: "Avalie esta conversa",
    feedbackOptional: "Feedback (opcional)",
    feedbackPlaceholder: "Compartilhe sua experiência ou sugestões...",
    characters: "caracteres",
    submitting: "Enviando...",
    submitRating: "Enviar Avaliação"
  },
  
  es: {
    // App title and descriptions
    appTitle: "Agente de Soporte Langflow",
    appDescription: "Continúa tu conversación o inicia una nueva",
    
    // Example questions
    exampleQuestions: [
      "¿Cómo instalo Langflow?",
      "¿Cómo puedo crear un componente personalizado?",
      "¿Hay algún problema reportado con el componente Google AI/Gemini?",
      "¿Cómo instalo paquetes personalizados en mi Langflow Desktop en Windows?",
    ],
    
    // Chat interface
    sendMessage: "Envía un mensaje...",
    send: "Enviar",
    thinking: "Pensando...",
    
    // Theme toggle
    theme: "Tema",
    lightTheme: "Tema claro",
    darkTheme: "Tema oscuro",
    systemTheme: "Tema del sistema",
    
    // Sidebar
    supportAgent: "Agente de Soporte",
    chat: "Chat",
    searchChatHistory: "Buscar historial del chat",
    exportChatHistory: "Exportar historial del chat",
    newChat: "Nuevo chat",
    messages: "mensajes",
    today: "Hoy",
    yesterday: "Ayer",
    daysAgo: "d hace",
    deleteConfirm: "¿Estás seguro de que quieres eliminar esta conversación? Esta acción no se puede deshacer.",
    deleteSession: "Eliminar Sesión",
    builtWithLangflow: "Construido con Langflow",
    errorDeleting: "Error al eliminar conversación. Inténtalo de nuevo.",
    errorExporting: "Error al exportar historial. Inténtalo de nuevo.",
    
    // Feedback form
    ratingPoor: "Malo",
    ratingAverage: "Regular",
    ratingGood: "Bueno",
    selectRating: "Por favor, selecciona una calificación de 1 a 3 estrellas.",
    errorSavingFeedback: "Error al guardar comentarios. Inténtalo de nuevo.",
    thankYouFeedback: "¡Gracias por tus comentarios!",
    ratingHelps: "Tu calificación nos ayuda a mejorar.",
    howWasExperience: "¿Cómo fue tu experiencia?",
    rateConversation: "Califica esta conversación",
    feedbackOptional: "Comentarios (opcional)",
    feedbackPlaceholder: "Comparte tu experiencia o sugerencias...",
    characters: "caracteres",
    submitting: "Enviando...",
    submitRating: "Enviar Calificación"
  }
} as const;

export type TranslationKey = keyof typeof translations.en;