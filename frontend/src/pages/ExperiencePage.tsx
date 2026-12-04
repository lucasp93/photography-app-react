import React from 'react';
import { Card, ListGroup } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';

interface ExperienceItem {
    title: string;
    description: string;
}

interface ExperienceCard {
    header: string;
    items: ExperienceItem[];
}

export const ExperiencePage: React.FC = () => {
    const { t } = useTranslation();
    const cards = t('experience.cards', { returnObjects: true }) as ExperienceCard[];

    return (
        <div className="flex flex-col items-center flex-1 bg-gray-100 py-6">
            <h1 className="text-4xl md:text-5xl font-light tracking-wide capitalize">
                {t('experience.title')}
            </h1>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 mb-4 px-4 w-full max-w-7xl">
                {cards.map((card, cardIndex) => (
                    <Card key={cardIndex} border="secondary">
                        <Card.Header>{card.header}</Card.Header>
                        <Card.Body>
                            <ListGroup>
                                {card.items.map((item, itemIndex) => (
                                    <ListGroup.Item key={itemIndex}>
                                        <p><b>{item.title}</b></p>
                                        <p>{item.description}</p>
                                    </ListGroup.Item>
                                ))}
                            </ListGroup>
                        </Card.Body>
                    </Card>
                ))}
            </div>
        </div>
    )
}