import type { Request, Response } from 'express';

import { parseInput } from '../../lib/parseInput';
import { parseId } from '../../lib/parseId';
import { createEventSchema } from './event.schemas';
import type { EventService } from './event.service';

export class EventController {
  constructor(private readonly events: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const input = parseInput(createEventSchema, req.body);
    res.status(201).json(await this.events.create(input));
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.events.getById(parseId(req.params)));
  };

  update = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.events.update(parseId(req.params), req.body));
  };
}
