import type { Request, Response } from 'express';

import type { EventService } from './event.service';

export class EventController {
  constructor(private readonly events: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const event = await this.events.create({
      ...req.body,
      startsAt: new Date(req.body?.startsAt),
    });
    res.status(201).json(event);
  };
}
