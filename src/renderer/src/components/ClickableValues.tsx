import React, { useState } from 'react'

/** A name that opens its filter when clicked
 *  @param value The name shown
 *  @param onClick What a click does
 *  @param count When given, how many videos the filter holds, shown above the name on hover
 *  @returns The clickable name
 */
export function ClickableValue({
	value,
	onClick,
	count
}: {
	value: string
	onClick: (event: React.MouseEvent) => void
	count?: number
}): React.ReactElement {
	// Where the count goes, in window coordinates: fixed, because the scrolling page around the name
	// would clip an absolutely positioned one
	const [tip, setTip] = useState<{ x: number; y: number } | null>(null)
	return (
		<span
			onClick={onClick}
			style={{
				color: 'var(--color-primary)',
				cursor: 'pointer'
			}}
			onMouseEnter={(e) => {
				e.currentTarget.style.color = 'var(--color-primary-dark)'
				if (count === undefined) return
				const rect = e.currentTarget.getBoundingClientRect()
				setTip({ x: rect.left + rect.width / 2, y: rect.top })
			}}
			onMouseLeave={(e) => {
				e.currentTarget.style.color = 'var(--color-primary)'
				setTip(null)
			}}
		>
			{value}
			{tip && count !== undefined && (
				<span
					role="tooltip"
					style={{
						position: 'fixed',
						left: tip.x,
						top: tip.y - 6,
						transform: 'translate(-50%, -100%)',
						padding: '3px 8px',
						borderRadius: '4px',
						background: 'var(--color-text)',
						color: 'var(--color-background)',
						fontSize: '0.75rem',
						whiteSpace: 'nowrap',
						pointerEvents: 'none',
						zIndex: 1000
					}}
				>
					{count} video{count !== 1 ? 's' : ''}
				</span>
			)}
		</span>
	)
}

export function ClickableValues({
	values,
	label
}: {
	values: Array<{ value: string; count?: number; onClick: (event: React.MouseEvent) => void }>
	label: string
}): React.ReactElement | null {
	if (values.length === 0) return null
	return (
		<div
			style={{
				display: 'flex',
				justifyContent: 'space-between',
				padding: '8px 0',
				borderBottom: '1px solid var(--color-background-mute)'
			}}
		>
			<span style={{ fontWeight: 500, color: 'var(--color-text)' }}>{label}</span>
			<span
				style={{
					color: 'var(--color-text-soft)',
					display: 'flex',
					flexWrap: 'wrap',
					gap: '0',
					alignItems: 'center'
				}}
			>
				{values.map((item, index) => (
					<span key={index} style={{ display: 'inline-flex', alignItems: 'center' }}>
						<ClickableValue value={item.value} count={item.count} onClick={item.onClick} />
						{index < values.length - 1 && <span style={{ marginRight: '4px' }}>,</span>}
					</span>
				))}
			</span>
		</div>
	)
}

export function ClickableFilterValues({
	values,
	label,
	onFilterClick
}: {
	values: string[]
	label: string
	onFilterClick: (category: string, value: string, inBackground?: boolean) => void
}): React.ReactElement | null {
	if (values.length === 0) return null
	const displayLabel = label.charAt(0) + label.slice(1).toLowerCase()
	return (
		<div
			style={{
				display: 'flex',
				justifyContent: 'space-between',
				padding: '8px 0',
				borderBottom: '1px solid var(--color-background-mute)'
			}}
		>
			<span style={{ fontWeight: 500, color: 'var(--color-text)' }}>{displayLabel}</span>
			<span
				style={{
					color: 'var(--color-text-soft)',
					display: 'flex',
					flexWrap: 'wrap',
					gap: '0',
					alignItems: 'center'
				}}
			>
				{values.map((value, index) => (
					<span key={index} style={{ display: 'inline-flex', alignItems: 'center' }}>
						<ClickableValue
							value={value}
							onClick={(event) =>
								onFilterClick(label, value, event.ctrlKey || event.metaKey)
							}
						/>
						{index < values.length - 1 && <span style={{ marginRight: '4px' }}>,</span>}
					</span>
				))}
			</span>
		</div>
	)
}

export function ClickableSingleValue({
	value,
	label,
	onFilterClick
}: {
	value: string
	label: string
	onFilterClick: (category: string, value: string, inBackground?: boolean) => void
}): React.ReactElement | null {
	if (!value) return null
	const displayLabel = label.charAt(0) + label.slice(1).toLowerCase()
	return (
		<div
			style={{
				display: 'flex',
				justifyContent: 'space-between',
				padding: '8px 0',
				borderBottom: '1px solid var(--color-background-mute)'
			}}
		>
			<span style={{ fontWeight: 500, color: 'var(--color-text)' }}>{displayLabel}</span>
			<span style={{ color: 'var(--color-text-soft)' }}>
				<ClickableValue
					value={value}
					onClick={(event) => onFilterClick(label, value, event.ctrlKey || event.metaKey)}
				/>
			</span>
		</div>
	)
}
