/**
 * Simple Markdown Text Renderer
 * Supports hashtags, bold, italic, headings, and proper line breaks
 */

import React from 'react';
import { View, Text, TextStyle, Platform } from 'react-native';

interface MarkdownTextProps {
	children: string;
	style?: TextStyle;
}

export default function MarkdownText({ children, style }: MarkdownTextProps) {
	const parseInlineFormatting = (text: string, lineIdx: number): React.ReactNode[] => {
		const parts: React.ReactNode[] = [];
		let processedText = text;
		let offset = 0;

		// Process bold first (to avoid conflicts with italic)
		processedText = processedText.replace(/\*\*([^*]+)\*\*/g, (match, content, index) => {
			parts.push({
				type: 'text',
				text: processedText.substring(offset, index),
				index: offset,
			});
			parts.push({
				type: 'bold',
				text: content,
				index: index,
			});
			offset = index + match.length;
			return '';
		});

		// Add remaining text after bold processing
		if (offset < text.length) {
			parts.push({
				type: 'text',
				text: text.substring(offset),
				index: offset,
			});
		}

		// Now process the parts for italic, code, and hashtags
		const finalParts: React.ReactNode[] = [];
		
		parts.forEach((part: any, partIdx: number) => {
			if (part.type === 'bold') {
				finalParts.push(
					<Text key={`bold-${lineIdx}-${partIdx}`} style={[style, { fontWeight: '700' }]}>
						{part.text}
					</Text>
				);
			} else {
				// Process text for italic, code, and hashtags
				let textOffset = 0;
				const textParts: React.ReactNode[] = [];
				const text = part.text;

				// Process code blocks first
				const codeMatches: Array<{ index: number; length: number; content: string }> = [];
				const codeRegex = /`([^`]+)`/g;
				let codeMatch;
				while ((codeMatch = codeRegex.exec(text)) !== null) {
					codeMatches.push({
						index: codeMatch.index,
						length: codeMatch[0].length,
						content: codeMatch[1],
					});
				}

				// Process hashtags
				const hashtagMatches: Array<{ index: number; length: number; content: string }> = [];
				const hashtagRegex = /#([a-zA-Z0-9_]+)/g;
				let hashtagMatch;
				while ((hashtagMatch = hashtagRegex.exec(text)) !== null) {
					hashtagMatches.push({
						index: hashtagMatch.index,
						length: hashtagMatch[0].length,
						content: hashtagMatch[1],
					});
				}

				// Process italic (single asterisk, not part of bold)
				const italicMatches: Array<{ index: number; length: number; content: string }> = [];
				const italicRegex = /\*([^*]+)\*/g;
				let italicMatch;
				while ((italicMatch = italicRegex.exec(text)) !== null) {
					// Check if this is not part of a bold marker
					const beforeChar = text[italicMatch.index - 1];
					const afterEnd = text[italicMatch.index + italicMatch[0].length];
					if (beforeChar !== '*' && afterEnd !== '*') {
						italicMatches.push({
							index: italicMatch.index,
							length: italicMatch[0].length,
							content: italicMatch[1],
						});
					}
				}

				// Combine all matches and sort
				const allMatches = [
					...codeMatches.map(m => ({ ...m, type: 'code' })),
					...hashtagMatches.map(m => ({ ...m, type: 'hashtag' })),
					...italicMatches.map(m => ({ ...m, type: 'italic' })),
				].sort((a, b) => a.index - b.index);

				// Remove overlapping matches (prioritize code > hashtag > italic)
				const filteredMatches: Array<{ index: number; length: number; content: string; type: string }> = [];
				allMatches.forEach(match => {
					const overlaps = filteredMatches.some(existing =>
						match.index < existing.index + existing.length &&
						match.index + match.length > existing.index
					);
					if (!overlaps) {
						filteredMatches.push(match);
					}
				});

				// Build text parts
				filteredMatches.forEach((match, matchIdx) => {
					if (match.index > textOffset) {
						textParts.push(text.substring(textOffset, match.index));
					}

					let formattedStyle: TextStyle = {};
					if (match.type === 'hashtag') {
						formattedStyle = { color: '#4E87FF', fontWeight: '600' };
					} else if (match.type === 'italic') {
						formattedStyle = { fontStyle: 'italic' };
					} else if (match.type === 'code') {
						formattedStyle = {
							backgroundColor: '#F3F4F6',
							fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
							paddingHorizontal: 4,
							paddingVertical: 2,
							borderRadius: 4,
						};
					}

					const formattedContent = match.type === 'hashtag' ? `#${match.content}` : match.content;
					textParts.push(
						<Text key={`format-${lineIdx}-${partIdx}-${matchIdx}`} style={[style, formattedStyle]}>
							{formattedContent}
						</Text>
					);

					textOffset = match.index + match.length;
				});

				if (textOffset < text.length) {
					textParts.push(text.substring(textOffset));
				}

				if (textParts.length > 0) {
					finalParts.push(
						<Text key={`text-${lineIdx}-${partIdx}`} style={style}>
							{textParts}
						</Text>
					);
				}
			}
		});

		return finalParts.length > 0 ? finalParts : [<Text key={`default-${lineIdx}`} style={style}>{text}</Text>];
	};

	const parseMarkdown = (text: string): React.ReactNode[] => {
		const lines = text.split('\n');
		const result: React.ReactNode[] = [];

		lines.forEach((line, lineIdx) => {
			// Check for headings first (must be at start of line) - check from most specific to least
			if (line.startsWith('#### ')) {
				result.push(
					<View key={`h4-${lineIdx}`} style={{ marginTop: lineIdx > 0 ? 10 : 0, marginBottom: 6 }}>
						<Text style={[style, { fontSize: 15, fontWeight: '700' }]}>
							{line.substring(5)}
						</Text>
					</View>
				);
			} else if (line.startsWith('### ')) {
				result.push(
					<View key={`h3-${lineIdx}`} style={{ marginTop: lineIdx > 0 ? 12 : 0, marginBottom: 8 }}>
						<Text style={[style, { fontSize: 16, fontWeight: '700' }]}>
							{line.substring(4)}
						</Text>
					</View>
				);
			} else if (line.startsWith('## ')) {
				result.push(
					<View key={`h2-${lineIdx}`} style={{ marginTop: lineIdx > 0 ? 12 : 0, marginBottom: 8 }}>
						<Text style={[style, { fontSize: 18, fontWeight: '700' }]}>
							{line.substring(3)}
						</Text>
					</View>
				);
			} else if (line.startsWith('# ') && !line.startsWith('##')) {
				result.push(
					<View key={`h1-${lineIdx}`} style={{ marginTop: lineIdx > 0 ? 12 : 0, marginBottom: 8 }}>
						<Text style={[style, { fontSize: 20, fontWeight: '700' }]}>
							{line.substring(2)}
						</Text>
					</View>
				);
			} else if (line.trim()) {
				const formattedParts = parseInlineFormatting(line, lineIdx);
				result.push(
					<Text key={`line-${lineIdx}`} style={[style, { marginBottom: 4, lineHeight: 22 }]}>
						{formattedParts}
					</Text>
				);
			} else {
				// Empty line - add spacing
				result.push(<View key={`empty-${lineIdx}`} style={{ height: 8 }} />);
			}
		});

		return result.length > 0 ? result : [<Text key="default" style={style}>{text}</Text>];
	};

	return <View>{parseMarkdown(children)}</View>;
}
