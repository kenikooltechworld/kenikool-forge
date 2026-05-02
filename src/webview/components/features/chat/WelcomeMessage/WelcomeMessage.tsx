/**
 * Welcome message component for chat interface
 *
 * Displays welcome content and feature highlights when chat is empty
 */

import { Bot, FileText, MessageCircle, Rocket, Wrench } from 'lucide-react';
import React from 'react';
import { WelcomeMessageProps } from './WelcomeMessage.types';

export const WelcomeMessage: React.FC<WelcomeMessageProps> = ({ className = '' }) => {
  const features = [
    {
      icon: <MessageCircle size={20} />,
      text: 'Natural conversation with AI models',
    },
    {
      icon: <Wrench size={20} />,
      text: 'Advanced tool calling capabilities',
    },
    {
      icon: <FileText size={20} />,
      text: 'Spec-driven development workflows',
    },
    {
      icon: <Bot size={20} />,
      text: 'Autonomous agent execution',
    },
  ];

  const welcomeClasses = ['max-w-2xl mx-auto text-center space-y-8 p-8', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={welcomeClasses}>
      <div className="flex justify-center mb-6">
        <Rocket size={48} className="text-kf-primary" />
      </div>

      <div className="space-y-4">
        <h2 className="text-3xl font-bold text-kf-primary">Welcome to Kenikool Forge</h2>
        <p className="text-lg text-vscode opacity-80 leading-relaxed">
          Your AI coding assistant is ready to help you with development tasks.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
        {features.map((feature, index) => (
          <div
            key={index}
            className="flex items-center gap-3 p-4 rounded-lg border border-vscode btn-vscode-secondary transition-colors duration-200"
          >
            <span className="text-kf-primary flex-shrink-0">{feature.icon}</span>
            <span className="text-sm text-vscode">{feature.text}</span>
          </div>
        ))}
      </div>

      <div className="btn-vscode-secondary rounded-lg p-6 border border-vscode text-left max-w-lg mx-auto">
        <h3 className="text-lg font-semibold text-kf-primary mb-4">Getting Started</h3>
        <ul className="space-y-3 text-sm text-vscode opacity-80">
          <li className="flex items-start gap-2">
            <span className="text-kf-primary font-bold mt-0.5">→</span>
            <span>Type a message in the input below to start chatting</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-kf-primary font-bold mt-0.5">→</span>
            <span>Use the "Model" button to select different AI models</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-kf-primary font-bold mt-0.5">→</span>
            <span>Click "New Chat" to start a fresh conversation</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-kf-primary font-bold mt-0.5">→</span>
            <span>Access settings through the VS Code command palette</span>
          </li>
        </ul>
      </div>
    </div>
  );
};
