import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  workRequestDraftSchema,
  type WorkRequestDraft,
} from './core/workspace.contracts';

export type WorkspaceView =
  | 'overview'
  | 'projects'
  | 'work'
  | 'approvals'
  | 'evidence'
  | 'settings';

const VIEW_TITLES: Record<WorkspaceView, string> = {
  overview: 'Workspace',
  projects: 'Projects',
  work: 'Work',
  approvals: 'Approvals',
  evidence: 'Evidence',
  settings: 'Settings',
};

const VIEW_DESCRIPTIONS: Record<WorkspaceView, string> = {
  overview: 'Describe the outcome. Review the plan. Stay in control.',
  projects: 'Choose which repositories Warrantline is allowed to inspect.',
  work: 'Follow work from request to independently checked result.',
  approvals: 'Review each permission request before an operation can proceed.',
  evidence: 'See what actually happened and how each result was verified.',
  settings: 'Manage workspace preferences and connection boundaries.',
};

@Component({
  selector: 'wl-root',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  readonly activeView = signal<WorkspaceView>('overview');
  readonly connectDialogOpen = signal(false);
  readonly developerViewOpen = signal(false);
  readonly requestDraft = signal<WorkRequestDraft | null>(null);
  readonly requestFeedback = signal<string | null>(null);

  readonly pageTitle = computed(() => VIEW_TITLES[this.activeView()]);
  readonly pageDescription = computed(() => VIEW_DESCRIPTIONS[this.activeView()]);

  readonly navigation: ReadonlyArray<{ id: WorkspaceView; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'projects', label: 'Projects' },
    { id: 'work', label: 'Work' },
    { id: 'approvals', label: 'Approvals' },
    { id: 'evidence', label: 'Evidence' },
    { id: 'settings', label: 'Settings' },
  ];

  readonly requestForm = new FormGroup({
    summary: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(12),
        Validators.maxLength(2000),
      ],
    }),
    intent: new FormControl<'inspect' | 'propose_change'>('inspect', {
      nonNullable: true,
    }),
  });

  navigate(view: WorkspaceView): void {
    this.activeView.set(view);
    this.requestFeedback.set(null);
  }

  openConnectDialog(): void {
    this.connectDialogOpen.set(true);
  }

  closeConnectDialog(): void {
    this.connectDialogOpen.set(false);
  }

  toggleDeveloperView(): void {
    this.developerViewOpen.update((open) => !open);
  }

  reviewRequest(): void {
    this.requestFeedback.set(null);
    this.requestForm.markAllAsTouched();

    if (this.requestForm.invalid) {
      this.requestFeedback.set(
        'Describe the outcome in at least 12 characters. Do not enter passwords or access tokens.',
      );
      return;
    }

    const parsed = workRequestDraftSchema.safeParse(this.requestForm.getRawValue());

    if (!parsed.success) {
      this.requestFeedback.set(
        'This request could not be validated. Review the description and try again.',
      );
      return;
    }

    this.requestDraft.set(parsed.data);
    this.requestFeedback.set(
      'Draft created in this tab only. It has not been sent to a worker or executed.',
    );
  }

  clearDraft(): void {
    this.requestDraft.set(null);
    this.requestFeedback.set(null);
    this.requestForm.reset({
      summary: '',
      intent: 'inspect',
    });
  }

  get summaryLength(): number {
    return this.requestForm.controls.summary.value.length;
  }
}
