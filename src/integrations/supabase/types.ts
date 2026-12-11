export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      _backup_desvinculo_nicolas_20261013: {
        Row: {
          cpf_encrypted: string | null
          cpf_hash: string | null
          cpf_ultimos3: string | null
          id: string | null
          salvo_em: string | null
          telefone: string | null
        }
        ComputedFields: never
        Insert: {
          cpf_encrypted?: string | null
          cpf_hash?: string | null
          cpf_ultimos3?: string | null
          id?: string | null
          salvo_em?: string | null
          telefone?: string | null
        }
        Update: {
          cpf_encrypted?: string | null
          cpf_hash?: string | null
          cpf_ultimos3?: string | null
          id?: string | null
          salvo_em?: string | null
          telefone?: string | null
        }
        Relationships: []
      }
      _golive_2027_backup: {
        Row: {
          ativo: boolean | null
          capturado_em: string
          conteudo: string | null
          id: number
          registro_id: string
          tabela: string
          vendavel_ate: string | null
          vendavel_desde: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          capturado_em?: string
          conteudo?: string | null
          id?: number
          registro_id: string
          tabela: string
          vendavel_ate?: string | null
          vendavel_desde?: string | null
        }
        Update: {
          ativo?: boolean | null
          capturado_em?: string
          conteudo?: string | null
          id?: number
          registro_id?: string
          tabela?: string
          vendavel_ate?: string | null
          vendavel_desde?: string | null
        }
        Relationships: []
      }
      _golive_2027_contagens: {
        Row: {
          capturado_em: string
          id: number
          metrica: string
          rotulo: string
          valor: string | null
        }
        ComputedFields: never
        Insert: {
          capturado_em?: string
          id?: number
          metrica: string
          rotulo: string
          valor?: string | null
        }
        Update: {
          capturado_em?: string
          id?: number
          metrica?: string
          rotulo?: string
          valor?: string | null
        }
        Relationships: []
      }
      adquirentes_config: {
        Row: {
          adquirente: string
          aluguel_mensal: number
          ativo: boolean
          bandeira_padrao: string
          created_at: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          adquirente?: string
          aluguel_mensal?: number
          ativo?: boolean
          bandeira_padrao?: string
          created_at?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          adquirente?: string
          aluguel_mensal?: number
          ativo?: boolean
          bandeira_padrao?: string
          created_at?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      adquirentes_taxas: {
        Row: {
          adquirente: string
          ativo: boolean
          bandeira: string
          created_at: string
          id: string
          intervalo_parcelas_dias: number | null
          modalidade: Database["public"]["Enums"]["adquirente_modalidade"]
          prazo_recebimento_dias: number | null
          prazo_unidade: string
          taxa_percentual: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          adquirente?: string
          ativo?: boolean
          bandeira: string
          created_at?: string
          id?: string
          intervalo_parcelas_dias?: number | null
          modalidade: Database["public"]["Enums"]["adquirente_modalidade"]
          prazo_recebimento_dias?: number | null
          prazo_unidade?: string
          taxa_percentual?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          adquirente?: string
          ativo?: boolean
          bandeira?: string
          created_at?: string
          id?: string
          intervalo_parcelas_dias?: number | null
          modalidade?: Database["public"]["Enums"]["adquirente_modalidade"]
          prazo_recebimento_dias?: number | null
          prazo_unidade?: string
          taxa_percentual?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      agenda_diaria_log: {
        Row: {
          data: string
          enviado_em: string
          id: string
          profissional_id: string
          total_eventos: number
        }
        ComputedFields: never
        Insert: {
          data: string
          enviado_em?: string
          id?: string
          profissional_id: string
          total_eventos?: number
        }
        Update: {
          data?: string
          enviado_em?: string
          id?: string
          profissional_id?: string
          total_eventos?: number
        }
        Relationships: []
      }
      agenda_notificacoes_log: {
        Row: {
          agenda_id: string
          enviado_em: string
          evento: string
          id: string
          origem: string | null
        }
        ComputedFields: never
        Insert: {
          agenda_id: string
          enviado_em?: string
          evento: string
          id?: string
          origem?: string | null
        }
        Update: {
          agenda_id?: string
          enviado_em?: string
          evento?: string
          id?: string
          origem?: string | null
        }
        Relationships: []
      }
      agenda_presencas: {
        Row: {
          agenda_id: string
          comparecimento: boolean
          created_at: string
          data: string
          id: string
          marcado_por: string
          observacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agenda_id: string
          comparecimento: boolean
          created_at?: string
          data: string
          id?: string
          marcado_por: string
          observacao?: string | null
          updated_at?: string
        }
        Update: {
          agenda_id?: string
          comparecimento?: boolean
          created_at?: string
          data?: string
          id?: string
          marcado_por?: string
          observacao?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_presencas_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "agenda_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_presencas_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "v_servicos_agenda"
            referencedColumns: ["agenda_id"]
          },
        ]
      }
      agenda_servicos: {
        Row: {
          aluno_id: string | null
          atividade: string
          consultor_id: string | null
          created_at: string
          credito_origem: string | null
          data_especifica: string | null
          data_inicio: string | null
          dia_semana: number
          horario_fim: string
          horario_inicio: string
          id: string
          local: string
          observacoes: string | null
          profissional_id: string
          protocolo: string | null
          tipo: string
          updated_at: string
          visivel_portal: boolean
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          atividade: string
          consultor_id?: string | null
          created_at?: string
          credito_origem?: string | null
          data_especifica?: string | null
          data_inicio?: string | null
          dia_semana: number
          horario_fim: string
          horario_inicio: string
          id?: string
          local: string
          observacoes?: string | null
          profissional_id: string
          protocolo?: string | null
          tipo?: string
          updated_at?: string
          visivel_portal?: boolean
        }
        Update: {
          aluno_id?: string | null
          atividade?: string
          consultor_id?: string | null
          created_at?: string
          credito_origem?: string | null
          data_especifica?: string | null
          data_inicio?: string | null
          dia_semana?: number
          horario_fim?: string
          horario_inicio?: string
          id?: string
          local?: string
          observacoes?: string | null
          profissional_id?: string
          protocolo?: string | null
          tipo?: string
          updated_at?: string
          visivel_portal?: boolean
        }
        Relationships: []
      }
      agenda_servicos_excecoes: {
        Row: {
          agenda_id: string
          created_at: string
          created_by: string | null
          data_excecao: string
          id: string
        }
        ComputedFields: never
        Insert: {
          agenda_id: string
          created_at?: string
          created_by?: string | null
          data_excecao: string
          id?: string
        }
        Update: {
          agenda_id?: string
          created_at?: string
          created_by?: string | null
          data_excecao?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_servicos_excecoes_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "agenda_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_servicos_excecoes_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "v_servicos_agenda"
            referencedColumns: ["agenda_id"]
          },
        ]
      }
      aluno_calendar_tokens: {
        Row: {
          acessos_total: number
          aluno_id: string
          created_at: string
          id: string
          integrado_em: string | null
          primeiro_acesso_em: string | null
          revogado_em: string | null
          revogado_por: string | null
          rl_contagem: number
          rl_janela: string | null
          token: string | null
          token_hash: string
          ultimo_acesso_em: string | null
        }
        ComputedFields: never
        Insert: {
          acessos_total?: number
          aluno_id: string
          created_at?: string
          id?: string
          integrado_em?: string | null
          primeiro_acesso_em?: string | null
          revogado_em?: string | null
          revogado_por?: string | null
          rl_contagem?: number
          rl_janela?: string | null
          token?: string | null
          token_hash: string
          ultimo_acesso_em?: string | null
        }
        Update: {
          acessos_total?: number
          aluno_id?: string
          created_at?: string
          id?: string
          integrado_em?: string | null
          primeiro_acesso_em?: string | null
          revogado_em?: string | null
          revogado_por?: string | null
          rl_contagem?: number
          rl_janela?: string | null
          token?: string | null
          token_hash?: string
          ultimo_acesso_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "aluno_calendar_tokens_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aluno_calendar_tokens_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      aluno_licencas: {
        Row: {
          aluno_id: string
          arquivo_url: string | null
          created_at: string
          criado_por: string
          data_fim: string
          data_inicio: string
          dias: number
          id: string
          motivo: string | null
          plano_id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          arquivo_url?: string | null
          created_at?: string
          criado_por: string
          data_fim: string
          data_inicio: string
          dias: number
          id?: string
          motivo?: string | null
          plano_id: string
          tipo: string
          updated_at?: string
        }
        Update: {
          aluno_id?: string
          arquivo_url?: string | null
          created_at?: string
          criado_por?: string
          data_fim?: string
          data_inicio?: string
          dias?: number
          id?: string
          motivo?: string | null
          plano_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      alunos: {
        Row: {
          aluno_2025: boolean
          aluno_desde: string | null
          bairro: string | null
          cep: string | null
          cidade: string | null
          complemento: string | null
          consultor_id: string | null
          cpf_encrypted: string | null
          cpf_hash: string | null
          cpf_ultimos3: string | null
          created_at: string
          current_pipeline_stage_id: string | null
          data_nascimento: string | null
          email: string | null
          foto_url: string | null
          frequencia_semanal: number | null
          id: string
          is_equipe: boolean
          logradouro: string | null
          motivo_perda: string | null
          nome: string
          numero: string | null
          observacoes: string | null
          responsavel_id: string | null
          rg: string | null
          sexo: string | null
          status: string
          telefone: string | null
          uf: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_2025?: boolean
          aluno_desde?: string | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          complemento?: string | null
          consultor_id?: string | null
          cpf_encrypted?: string | null
          cpf_hash?: string | null
          cpf_ultimos3?: string | null
          created_at?: string
          current_pipeline_stage_id?: string | null
          data_nascimento?: string | null
          email?: string | null
          foto_url?: string | null
          frequencia_semanal?: number | null
          id?: string
          is_equipe?: boolean
          logradouro?: string | null
          motivo_perda?: string | null
          nome: string
          numero?: string | null
          observacoes?: string | null
          responsavel_id?: string | null
          rg?: string | null
          sexo?: string | null
          status?: string
          telefone?: string | null
          uf?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          aluno_2025?: boolean
          aluno_desde?: string | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          complemento?: string | null
          consultor_id?: string | null
          cpf_encrypted?: string | null
          cpf_hash?: string | null
          cpf_ultimos3?: string | null
          created_at?: string
          current_pipeline_stage_id?: string | null
          data_nascimento?: string | null
          email?: string | null
          foto_url?: string | null
          frequencia_semanal?: number | null
          id?: string
          is_equipe?: boolean
          logradouro?: string | null
          motivo_perda?: string | null
          nome?: string
          numero?: string | null
          observacoes?: string | null
          responsavel_id?: string | null
          rg?: string | null
          sexo?: string | null
          status?: string
          telefone?: string | null
          uf?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alunos_current_pipeline_stage_id_fkey"
            columns: ["current_pipeline_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      alunos_notas_internas: {
        Row: {
          aluno_id: string
          motivo_perda: string | null
          observacoes: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          motivo_perda?: string | null
          observacoes?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          aluno_id?: string
          motivo_perda?: string | null
          observacoes?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alunos_notas_internas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alunos_notas_internas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      arquivos_metodologicos_itens: {
        Row: {
          created_at: string
          enviado_por: string | null
          id: string
          nome_arquivo: string
          pasta_id: string | null
          storage_path: string
          tamanho_bytes: number | null
          tipo_mime: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enviado_por?: string | null
          id?: string
          nome_arquivo: string
          pasta_id?: string | null
          storage_path: string
          tamanho_bytes?: number | null
          tipo_mime?: string | null
        }
        Update: {
          created_at?: string
          enviado_por?: string | null
          id?: string
          nome_arquivo?: string
          pasta_id?: string | null
          storage_path?: string
          tamanho_bytes?: number | null
          tipo_mime?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "arquivos_metodologicos_itens_pasta_id_fkey"
            columns: ["pasta_id"]
            isOneToOne: false
            referencedRelation: "arquivos_metodologicos_pastas"
            referencedColumns: ["id"]
          },
        ]
      }
      arquivos_metodologicos_pastas: {
        Row: {
          created_at: string
          criado_por: string | null
          id: string
          nome: string
          parent_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          id?: string
          nome: string
          parent_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          id?: string
          nome?: string
          parent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "arquivos_metodologicos_pastas_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "arquivos_metodologicos_pastas"
            referencedColumns: ["id"]
          },
        ]
      }
      assistant_conversations: {
        Row: {
          aluno_id: string | null
          created_at: string
          escalou_em: string | null
          escalou_para_humano: boolean
          id: string
          messages: NonNullable<Json>
          resolvido: boolean | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          created_at?: string
          escalou_em?: string | null
          escalou_para_humano?: boolean
          id?: string
          messages?: NonNullable<Json>
          resolvido?: boolean | null
          updated_at?: string
        }
        Update: {
          aluno_id?: string | null
          created_at?: string
          escalou_em?: string | null
          escalou_para_humano?: boolean
          id?: string
          messages?: NonNullable<Json>
          resolvido?: boolean | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assistant_conversations_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assistant_conversations_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      audit_log: {
        Row: {
          created_at: string
          dados_antes: Json | null
          dados_depois: Json | null
          id: string
          operacao: string
          registro_id: string | null
          tabela: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dados_antes?: Json | null
          dados_depois?: Json | null
          id?: string
          operacao: string
          registro_id?: string | null
          tabela: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          dados_antes?: Json | null
          dados_depois?: Json | null
          id?: string
          operacao?: string
          registro_id?: string | null
          tabela?: string
          user_id?: string | null
        }
        Relationships: []
      }
      auditoria_inconsistencias: {
        Row: {
          aluno_id: string | null
          categoria: string
          descricao: string
          detectado_em: string
          id: string
          nota_resolucao: string | null
          registros_afetados: NonNullable<Json>
          resolvido_em: string | null
          resolvido_por: string | null
          severidade: string
          status: string
          subtipo: string
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          categoria: string
          descricao: string
          detectado_em?: string
          id?: string
          nota_resolucao?: string | null
          registros_afetados?: NonNullable<Json>
          resolvido_em?: string | null
          resolvido_por?: string | null
          severidade?: string
          status?: string
          subtipo: string
        }
        Update: {
          aluno_id?: string | null
          categoria?: string
          descricao?: string
          detectado_em?: string
          id?: string
          nota_resolucao?: string | null
          registros_afetados?: NonNullable<Json>
          resolvido_em?: string | null
          resolvido_por?: string | null
          severidade?: string
          status?: string
          subtipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "auditoria_inconsistencias_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auditoria_inconsistencias_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      avaliacao_anexos: {
        Row: {
          avaliacao_id: string
          created_at: string
          id: string
          nome_arquivo: string
          storage_path: string
          tipo: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          avaliacao_id: string
          created_at?: string
          id?: string
          nome_arquivo: string
          storage_path: string
          tipo?: string
          uploaded_by: string
        }
        Update: {
          avaliacao_id?: string
          created_at?: string
          id?: string
          nome_arquivo?: string
          storage_path?: string
          tipo?: string
          uploaded_by?: string
        }
        Relationships: []
      }
      avaliacao_funcional: {
        Row: {
          avaliacao_id: string
          created_at: string
          flex_mmii_dir: number | null
          flex_mmii_esq: number | null
          flex_psoas_dir: number | null
          flex_psoas_esq: number | null
          flex_quadriceps_dir: number | null
          flex_quadriceps_esq: number | null
          id: string
          observacoes: string | null
          ombro_re_dir: number | null
          ombro_re_esq: number | null
          ombro_ri_dir: number | null
          ombro_ri_esq: number | null
          quadril_re_dir: number | null
          quadril_re_esq: number | null
          quadril_ri_dir: number | null
          quadril_ri_esq: number | null
          toracica_dir: number | null
          toracica_esq: number | null
          tornozelo_dir: number | null
          tornozelo_esq: number | null
        }
        ComputedFields: never
        Insert: {
          avaliacao_id: string
          created_at?: string
          flex_mmii_dir?: number | null
          flex_mmii_esq?: number | null
          flex_psoas_dir?: number | null
          flex_psoas_esq?: number | null
          flex_quadriceps_dir?: number | null
          flex_quadriceps_esq?: number | null
          id?: string
          observacoes?: string | null
          ombro_re_dir?: number | null
          ombro_re_esq?: number | null
          ombro_ri_dir?: number | null
          ombro_ri_esq?: number | null
          quadril_re_dir?: number | null
          quadril_re_esq?: number | null
          quadril_ri_dir?: number | null
          quadril_ri_esq?: number | null
          toracica_dir?: number | null
          toracica_esq?: number | null
          tornozelo_dir?: number | null
          tornozelo_esq?: number | null
        }
        Update: {
          avaliacao_id?: string
          created_at?: string
          flex_mmii_dir?: number | null
          flex_mmii_esq?: number | null
          flex_psoas_dir?: number | null
          flex_psoas_esq?: number | null
          flex_quadriceps_dir?: number | null
          flex_quadriceps_esq?: number | null
          id?: string
          observacoes?: string | null
          ombro_re_dir?: number | null
          ombro_re_esq?: number | null
          ombro_ri_dir?: number | null
          ombro_ri_esq?: number | null
          quadril_re_dir?: number | null
          quadril_re_esq?: number | null
          quadril_ri_dir?: number | null
          quadril_ri_esq?: number | null
          toracica_dir?: number | null
          toracica_esq?: number | null
          tornozelo_dir?: number | null
          tornozelo_esq?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_funcional_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: true
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_pliometria: {
        Row: {
          assimetria: number | null
          avaliacao_id: string
          created_at: string
          id: string
          observacoes: string | null
          potencia: number | null
          rsi: number | null
          salto_horizontal: number | null
          salto_vertical: number | null
          stiffness: number | null
          tempo_contato: number | null
        }
        ComputedFields: never
        Insert: {
          assimetria?: number | null
          avaliacao_id: string
          created_at?: string
          id?: string
          observacoes?: string | null
          potencia?: number | null
          rsi?: number | null
          salto_horizontal?: number | null
          salto_vertical?: number | null
          stiffness?: number | null
          tempo_contato?: number | null
        }
        Update: {
          assimetria?: number | null
          avaliacao_id?: string
          created_at?: string
          id?: string
          observacoes?: string | null
          potencia?: number | null
          rsi?: number | null
          salto_horizontal?: number | null
          salto_vertical?: number | null
          stiffness?: number | null
          tempo_contato?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_pliometria_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: true
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_protocolos: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          id: string
          is_default: boolean
          nome: string
          ordem: number
          permite_upload: boolean
          schema: NonNullable<Json>
          tipo_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          is_default?: boolean
          nome: string
          ordem?: number
          permite_upload?: boolean
          schema?: NonNullable<Json>
          tipo_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          is_default?: boolean
          nome?: string
          ordem?: number
          permite_upload?: boolean
          schema?: NonNullable<Json>
          tipo_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_protocolos_tipo_id_fkey"
            columns: ["tipo_id"]
            isOneToOne: false
            referencedRelation: "avaliacao_tipos"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_templates: {
        Row: {
          id: string
          schema: NonNullable<Json>
          tipo: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          schema?: NonNullable<Json>
          tipo: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          schema?: NonNullable<Json>
          tipo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      avaliacao_tipos: {
        Row: {
          ativo: boolean
          created_at: string
          engine: string
          icone: string | null
          id: string
          is_sistema: boolean
          nome: string
          ordem: number
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          engine?: string
          icone?: string | null
          id?: string
          is_sistema?: boolean
          nome: string
          ordem?: number
          slug: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          engine?: string
          icone?: string | null
          id?: string
          is_sistema?: boolean
          nome?: string
          ordem?: number
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      avaliacoes: {
        Row: {
          aluno_id: string
          arquivo_url: string | null
          avaliador_id: string
          created_at: string
          dados: Json | null
          data: string
          id: string
          observacoes: string | null
          origem: string
          protocolo_id: string | null
          tipo: string
          treino_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          arquivo_url?: string | null
          avaliador_id: string
          created_at?: string
          dados?: Json | null
          data?: string
          id?: string
          observacoes?: string | null
          origem?: string
          protocolo_id?: string | null
          tipo: string
          treino_id?: string | null
          updated_at?: string
        }
        Update: {
          aluno_id?: string
          arquivo_url?: string | null
          avaliador_id?: string
          created_at?: string
          dados?: Json | null
          data?: string
          id?: string
          observacoes?: string | null
          origem?: string
          protocolo_id?: string | null
          tipo?: string
          treino_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "avaliacoes_protocolo_id_fkey"
            columns: ["protocolo_id"]
            isOneToOne: false
            referencedRelation: "avaliacao_protocolos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_treino_id_fkey"
            columns: ["treino_id"]
            isOneToOne: false
            referencedRelation: "treinos"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes_comparativos_salvos: {
        Row: {
          aluno_id: string
          created_at: string
          criado_por: string
          data_a: string | null
          data_b: string | null
          id: string
          intervalo_ate: string | null
          intervalo_de: string | null
          modo: string
          nota: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          criado_por: string
          data_a?: string | null
          data_b?: string | null
          id?: string
          intervalo_ate?: string | null
          intervalo_de?: string | null
          modo: string
          nota?: string | null
          titulo: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          criado_por?: string
          data_a?: string | null
          data_b?: string | null
          id?: string
          intervalo_ate?: string | null
          intervalo_de?: string | null
          modo?: string
          nota?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_comparativos_salvos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_comparativos_salvos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      banco_treinos_escolhas: {
        Row: {
          categoria: string
          categoria_override: string | null
          created_at: string
          dias_override: string[] | null
          escolhido_por: string
          exercicio_id: string | null
          id: string
          ordem: number
          repeticoes_override: string | null
          series_override: number | null
          subcategoria_override: string | null
          template_fase: string
          treino_nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          categoria_override?: string | null
          created_at?: string
          dias_override?: string[] | null
          escolhido_por: string
          exercicio_id?: string | null
          id?: string
          ordem: number
          repeticoes_override?: string | null
          series_override?: number | null
          subcategoria_override?: string | null
          template_fase: string
          treino_nome: string
          updated_at?: string
        }
        Update: {
          categoria?: string
          categoria_override?: string | null
          created_at?: string
          dias_override?: string[] | null
          escolhido_por?: string
          exercicio_id?: string | null
          id?: string
          ordem?: number
          repeticoes_override?: string | null
          series_override?: number | null
          subcategoria_override?: string | null
          template_fase?: string
          treino_nome?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "banco_treinos_escolhas_exercicio_id_fkey"
            columns: ["exercicio_id"]
            isOneToOne: false
            referencedRelation: "exercicios_personalizados"
            referencedColumns: ["id"]
          },
        ]
      }
      banco_treinos_personalizados: {
        Row: {
          conteudo: NonNullable<Json>
          created_at: string
          criado_por: string
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conteudo?: NonNullable<Json>
          created_at?: string
          criado_por: string
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          conteudo?: NonNullable<Json>
          created_at?: string
          criado_por?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      beneficios: {
        Row: {
          ativo: boolean
          created_at: string
          data_fim: string | null
          data_inicio: string
          descricao: string | null
          id: string
          limite_por_periodo: number | null
          niveis_permitidos: Database["public"]["Enums"]["clube_nivel_membro"][]
          parceiro_id: string
          periodicidade: Database["public"]["Enums"]["beneficio_periodicidade"]
          regra_uso: string | null
          tipo: Database["public"]["Enums"]["beneficio_tipo"]
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          descricao?: string | null
          id?: string
          limite_por_periodo?: number | null
          niveis_permitidos?: Database["public"]["Enums"]["clube_nivel_membro"][]
          parceiro_id: string
          periodicidade?: Database["public"]["Enums"]["beneficio_periodicidade"]
          regra_uso?: string | null
          tipo: Database["public"]["Enums"]["beneficio_tipo"]
          titulo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          descricao?: string | null
          id?: string
          limite_por_periodo?: number | null
          niveis_permitidos?: Database["public"]["Enums"]["clube_nivel_membro"][]
          parceiro_id?: string
          periodicidade?: Database["public"]["Enums"]["beneficio_periodicidade"]
          regra_uso?: string | null
          tipo?: Database["public"]["Enums"]["beneficio_tipo"]
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "beneficios_parceiro_id_fkey"
            columns: ["parceiro_id"]
            isOneToOne: false
            referencedRelation: "parceiros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beneficios_parceiro_id_fkey"
            columns: ["parceiro_id"]
            isOneToOne: false
            referencedRelation: "parceiros_publico"
            referencedColumns: ["id"]
          },
        ]
      }
      bodymap_region_overrides: {
        Row: {
          cx: number
          cy: number
          region_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          cx: number
          cy: number
          region_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          cx?: number
          cy?: number
          region_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      bodymap_shapes: {
        Row: {
          created_at: string
          id: string
          kind: string
          label: string
          points: NonNullable<Json>
          shape_key: string
          updated_at: string
          updated_by: string | null
          view: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          label: string
          points?: NonNullable<Json>
          shape_key: string
          updated_at?: string
          updated_by?: string | null
          view: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          label?: string
          points?: NonNullable<Json>
          shape_key?: string
          updated_at?: string
          updated_by?: string | null
          view?: string
        }
        Relationships: []
      }
      cadastro_trabalhista: {
        Row: {
          art_62_clt: boolean
          banco_horas_ativo: boolean
          carga_horaria_semanal_min: number | null
          created_at: string
          elegivel_ponto: boolean
          id: string
          limite_diario_min: number | null
          observacoes: string | null
          tipo_vinculo: Database["public"]["Enums"]["tipo_vinculo_trabalhista"]
          updated_at: string
          usuario_id: string
          valor_hora_aula: number | null
        }
        ComputedFields: never
        Insert: {
          art_62_clt?: boolean
          banco_horas_ativo?: boolean
          carga_horaria_semanal_min?: number | null
          created_at?: string
          elegivel_ponto?: boolean
          id?: string
          limite_diario_min?: number | null
          observacoes?: string | null
          tipo_vinculo?: Database["public"]["Enums"]["tipo_vinculo_trabalhista"]
          updated_at?: string
          usuario_id: string
          valor_hora_aula?: number | null
        }
        Update: {
          art_62_clt?: boolean
          banco_horas_ativo?: boolean
          carga_horaria_semanal_min?: number | null
          created_at?: string
          elegivel_ponto?: boolean
          id?: string
          limite_diario_min?: number | null
          observacoes?: string | null
          tipo_vinculo?: Database["public"]["Enums"]["tipo_vinculo_trabalhista"]
          updated_at?: string
          usuario_id?: string
          valor_hora_aula?: number | null
        }
        Relationships: []
      }
      cancelamento_motivos: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          ordem: number
          slug: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          ordem?: number
          slug: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          ordem?: number
          slug?: string
        }
        Relationships: []
      }
      cartoes_fatura: {
        Row: {
          ativo: boolean
          conta_bancaria: string | null
          created_at: string
          dia_vencimento_padrao: number | null
          forma_pagamento_padrao: string | null
          id: string
          identificador_pdf: string | null
          nome: string
          pagar_automatico_no_vencimento: boolean
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          conta_bancaria?: string | null
          created_at?: string
          dia_vencimento_padrao?: number | null
          forma_pagamento_padrao?: string | null
          id?: string
          identificador_pdf?: string | null
          nome: string
          pagar_automatico_no_vencimento?: boolean
        }
        Update: {
          ativo?: boolean
          conta_bancaria?: string | null
          created_at?: string
          dia_vencimento_padrao?: number | null
          forma_pagamento_padrao?: string | null
          id?: string
          identificador_pdf?: string | null
          nome?: string
          pagar_automatico_no_vencimento?: boolean
        }
        Relationships: []
      }
      cartoes_salvos: {
        Row: {
          aluno_id: string
          ativo: boolean
          brand: string
          created_at: string
          expiration_month: number
          expiration_year: number
          holder_name: string
          id: string
          is_default: boolean
          last4: string
          origem: string
          token_rede: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          ativo?: boolean
          brand: string
          created_at?: string
          expiration_month: number
          expiration_year: number
          holder_name: string
          id?: string
          is_default?: boolean
          last4: string
          origem?: string
          token_rede: string
          updated_at?: string
        }
        Update: {
          aluno_id?: string
          ativo?: boolean
          brand?: string
          created_at?: string
          expiration_month?: number
          expiration_year?: number
          holder_name?: string
          id?: string
          is_default?: boolean
          last4?: string
          origem?: string
          token_rede?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cartoes_salvos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartoes_salvos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      checkout_2027_tentativas: {
        Row: {
          aceite_id: string | null
          bandeira: string | null
          consultado_em: string | null
          created_at: string
          expira_em: string | null
          final_cartao: string | null
          finalidade: string
          id: string
          motivo: string | null
          obrigacao_avulsa_id: string | null
          parcelas: number
          proposta_id: string
          recorrencia: boolean
          ref: string | null
          simulado: boolean
          status: string
          tipo: string
          tokenizacao_id: string | null
          total_proposta_centavos: number
          updated_at: string
          valor_centavos: number
          fn_checkout_2027_tentativa_json: Json | null
        }
        ComputedFields: "fn_checkout_2027_tentativa_json"
        Insert: {
          aceite_id?: string | null
          bandeira?: string | null
          consultado_em?: string | null
          created_at?: string
          expira_em?: string | null
          final_cartao?: string | null
          finalidade?: string
          id?: string
          motivo?: string | null
          obrigacao_avulsa_id?: string | null
          parcelas?: number
          proposta_id: string
          recorrencia?: boolean
          ref?: string | null
          simulado?: boolean
          status?: string
          tipo: string
          tokenizacao_id?: string | null
          total_proposta_centavos: number
          updated_at?: string
          valor_centavos: number
        }
        Update: {
          aceite_id?: string | null
          bandeira?: string | null
          consultado_em?: string | null
          created_at?: string
          expira_em?: string | null
          final_cartao?: string | null
          finalidade?: string
          id?: string
          motivo?: string | null
          obrigacao_avulsa_id?: string | null
          parcelas?: number
          proposta_id?: string
          recorrencia?: boolean
          ref?: string | null
          simulado?: boolean
          status?: string
          tipo?: string
          tokenizacao_id?: string | null
          total_proposta_centavos?: number
          updated_at?: string
          valor_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "checkout_2027_tentativas_obrigacao_avulsa_id_fkey"
            columns: ["obrigacao_avulsa_id"]
            isOneToOne: false
            referencedRelation: "planos_2027_pagamentos_avulsos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkout_2027_tentativas_proposta_id_fkey"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas_planos_2027"
            referencedColumns: ["id"]
          },
        ]
      }
      ciclos_credito: {
        Row: {
          cobranca_id: string | null
          contrato_id: string
          created_at: string
          creditos_liberados: number
          creditos_usados: number
          data_fim: string | null
          data_inicio: string
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          cobranca_id?: string | null
          contrato_id: string
          created_at?: string
          creditos_liberados: number
          creditos_usados?: number
          data_fim?: string | null
          data_inicio: string
          id?: string
          status?: string
        }
        Update: {
          cobranca_id?: string | null
          contrato_id?: string
          created_at?: string
          creditos_liberados?: number
          creditos_usados?: number
          data_fim?: string | null
          data_inicio?: string
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ciclos_credito_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "cobrancas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ciclos_credito_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_cartao_parcelado"
            referencedColumns: ["cobranca_id"]
          },
          {
            foreignKeyName: "ciclos_credito_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_mensalidades"
            referencedColumns: ["cobranca_id"]
          },
          {
            foreignKeyName: "ciclos_credito_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ciclos_credito_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "vw_contratos_vencendo"
            referencedColumns: ["contrato_id"]
          },
        ]
      }
      clube_alertas: {
        Row: {
          aluno_id: string | null
          created_at: string
          id: string
          lido: boolean
          lido_em: string | null
          lido_por: string | null
          mensagem: string
          payload: NonNullable<Json>
          severidade: Database["public"]["Enums"]["clube_alerta_severidade"]
          tipo: Database["public"]["Enums"]["clube_alerta_tipo"]
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          created_at?: string
          id?: string
          lido?: boolean
          lido_em?: string | null
          lido_por?: string | null
          mensagem: string
          payload?: NonNullable<Json>
          severidade?: Database["public"]["Enums"]["clube_alerta_severidade"]
          tipo: Database["public"]["Enums"]["clube_alerta_tipo"]
        }
        Update: {
          aluno_id?: string | null
          created_at?: string
          id?: string
          lido?: boolean
          lido_em?: string | null
          lido_por?: string | null
          mensagem?: string
          payload?: NonNullable<Json>
          severidade?: Database["public"]["Enums"]["clube_alerta_severidade"]
          tipo?: Database["public"]["Enums"]["clube_alerta_tipo"]
        }
        Relationships: []
      }
      clube_aluno_badges: {
        Row: {
          aluno_id: string
          badge_id: string
          conquistado_em: string
          id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          badge_id: string
          conquistado_em?: string
          id?: string
        }
        Update: {
          aluno_id?: string
          badge_id?: string
          conquistado_em?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clube_aluno_badges_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clube_aluno_badges_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "clube_aluno_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "clube_badges"
            referencedColumns: ["id"]
          },
        ]
      }
      clube_badges: {
        Row: {
          ativo: boolean
          codigo: string
          created_at: string
          criterio: string
          descricao: string
          emoji: string
          id: string
          nome: string
          pontos_bonus: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo: string
          created_at?: string
          criterio: string
          descricao: string
          emoji?: string
          id?: string
          nome: string
          pontos_bonus?: number
        }
        Update: {
          ativo?: boolean
          codigo?: string
          created_at?: string
          criterio?: string
          descricao?: string
          emoji?: string
          id?: string
          nome?: string
          pontos_bonus?: number
        }
        Relationships: []
      }
      clube_clima_cache: {
        Row: {
          consultado_em: string
          data: string
          id: string
          motivo: string | null
          multiplicador_ativo: boolean
          precipitacao_mm: number | null
          temperatura_max: number | null
          temperatura_min: number | null
        }
        ComputedFields: never
        Insert: {
          consultado_em?: string
          data: string
          id?: string
          motivo?: string | null
          multiplicador_ativo?: boolean
          precipitacao_mm?: number | null
          temperatura_max?: number | null
          temperatura_min?: number | null
        }
        Update: {
          consultado_em?: string
          data?: string
          id?: string
          motivo?: string | null
          multiplicador_ativo?: boolean
          precipitacao_mm?: number | null
          temperatura_max?: number | null
          temperatura_min?: number | null
        }
        Relationships: []
      }
      clube_codigos_indicacao: {
        Row: {
          aluno_id: string
          codigo: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          codigo: string
          created_at?: string
        }
        Update: {
          aluno_id?: string
          codigo?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clube_codigos_indicacao_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clube_codigos_indicacao_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      clube_config: {
        Row: {
          chave: string
          descricao: string | null
          id: string
          updated_at: string
          updated_by: string | null
          valor: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          descricao?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
          valor: string
        }
        Update: {
          chave?: string
          descricao?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
          valor?: string
        }
        Relationships: []
      }
      clube_desafios: {
        Row: {
          created_at: string
          created_by: string | null
          data_fim: string
          data_inicio: string
          descricao: string | null
          id: string
          mensagem_recompensa: string | null
          meta_atingida: boolean
          meta_atingida_em: string | null
          pontos_recompensa: number | null
          progresso_atual: number
          recompensa_distribuida: boolean
          recompensa_distribuida_em: string | null
          status: string
          tipo_meta: string
          tipo_recompensa: string
          titulo: string
          updated_at: string
          valor_meta: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data_fim: string
          data_inicio: string
          descricao?: string | null
          id?: string
          mensagem_recompensa?: string | null
          meta_atingida?: boolean
          meta_atingida_em?: string | null
          pontos_recompensa?: number | null
          progresso_atual?: number
          recompensa_distribuida?: boolean
          recompensa_distribuida_em?: string | null
          status?: string
          tipo_meta: string
          tipo_recompensa?: string
          titulo: string
          updated_at?: string
          valor_meta: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data_fim?: string
          data_inicio?: string
          descricao?: string | null
          id?: string
          mensagem_recompensa?: string | null
          meta_atingida?: boolean
          meta_atingida_em?: string | null
          pontos_recompensa?: number | null
          progresso_atual?: number
          recompensa_distribuida?: boolean
          recompensa_distribuida_em?: string | null
          status?: string
          tipo_meta?: string
          tipo_recompensa?: string
          titulo?: string
          updated_at?: string
          valor_meta?: number
        }
        Relationships: []
      }
      clube_desafios_log: {
        Row: {
          aluno_id: string | null
          created_at: string
          desafio_id: string
          id: string
          pontos_recebidos: number | null
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          created_at?: string
          desafio_id: string
          id?: string
          pontos_recebidos?: number | null
        }
        Update: {
          aluno_id?: string | null
          created_at?: string
          desafio_id?: string
          id?: string
          pontos_recebidos?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "clube_desafios_log_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clube_desafios_log_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "clube_desafios_log_desafio_id_fkey"
            columns: ["desafio_id"]
            isOneToOne: false
            referencedRelation: "clube_desafios"
            referencedColumns: ["id"]
          },
        ]
      }
      clube_fortem_membros: {
        Row: {
          aluno_desde: string
          aluno_id: string
          cpf_hash: string | null
          created_at: string
          data_fim: string | null
          data_inicio: string
          fortem_id: string
          foto_url: string | null
          id: string
          nivel_membro: Database["public"]["Enums"]["clube_nivel_membro"]
          qr_secret: string
          status_membro: Database["public"]["Enums"]["clube_status_membro"]
          ultimo_refresh_qr: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_desde?: string
          aluno_id: string
          cpf_hash?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          fortem_id: string
          foto_url?: string | null
          id?: string
          nivel_membro?: Database["public"]["Enums"]["clube_nivel_membro"]
          qr_secret?: string
          status_membro?: Database["public"]["Enums"]["clube_status_membro"]
          ultimo_refresh_qr?: string | null
          updated_at?: string
        }
        Update: {
          aluno_desde?: string
          aluno_id?: string
          cpf_hash?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          fortem_id?: string
          foto_url?: string | null
          id?: string
          nivel_membro?: Database["public"]["Enums"]["clube_nivel_membro"]
          qr_secret?: string
          status_membro?: Database["public"]["Enums"]["clube_status_membro"]
          ultimo_refresh_qr?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clube_fortem_membros_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clube_fortem_membros_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      clube_historico: {
        Row: {
          acao: string
          aluno_id: string
          created_at: string
          created_by: string | null
          id: string
          label: string
          motivo_manual: string | null
          multiplicador: number
          multiplicador_clima: boolean
          pontos: number
          pontos_final: number
          referencia_id: string | null
          referencia_tipo: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          aluno_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          label: string
          motivo_manual?: string | null
          multiplicador?: number
          multiplicador_clima?: boolean
          pontos: number
          pontos_final: number
          referencia_id?: string | null
          referencia_tipo?: string | null
        }
        Update: {
          acao?: string
          aluno_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string
          motivo_manual?: string | null
          multiplicador?: number
          multiplicador_clima?: boolean
          pontos?: number
          pontos_final?: number
          referencia_id?: string | null
          referencia_tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clube_historico_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clube_historico_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      clube_indicacoes: {
        Row: {
          codigo: string
          convertido_em: string | null
          created_at: string
          created_by: string | null
          criada_em: string
          expira_em: string | null
          id: string
          indicado_id: string | null
          motivo_recusa: string | null
          origem: string
          padrinho_id: string
          pontos_indicado: number
          pontos_pagos: number
          sem_pontos_motivo: string | null
          status: string
          updated_at: string
          venda_id: string | null
        }
        ComputedFields: never
        Insert: {
          codigo?: string
          convertido_em?: string | null
          created_at?: string
          created_by?: string | null
          criada_em?: string
          expira_em?: string | null
          id?: string
          indicado_id?: string | null
          motivo_recusa?: string | null
          origem?: string
          padrinho_id: string
          pontos_indicado?: number
          pontos_pagos?: number
          sem_pontos_motivo?: string | null
          status?: string
          updated_at?: string
          venda_id?: string | null
        }
        Update: {
          codigo?: string
          convertido_em?: string | null
          created_at?: string
          created_by?: string | null
          criada_em?: string
          expira_em?: string | null
          id?: string
          indicado_id?: string | null
          motivo_recusa?: string | null
          origem?: string
          padrinho_id?: string
          pontos_indicado?: number
          pontos_pagos?: number
          sem_pontos_motivo?: string | null
          status?: string
          updated_at?: string
          venda_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clube_indicacoes_indicado_id_fkey"
            columns: ["indicado_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clube_indicacoes_indicado_id_fkey"
            columns: ["indicado_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "clube_indicacoes_padrinho_id_fkey"
            columns: ["padrinho_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clube_indicacoes_padrinho_id_fkey"
            columns: ["padrinho_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "clube_indicacoes_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_cancelamentos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "clube_indicacoes_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_vendas_resumo"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "clube_indicacoes_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clube_indicacoes_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_servicos"
            referencedColumns: ["venda_id"]
          },
        ]
      }
      clube_pontos: {
        Row: {
          aluno_id: string
          created_at: string
          id: string
          nivel: string
          pontos_expiram_em: string | null
          ranking_publico: boolean
          saldo: number
          total_acumulado: number
          total_resgatado: number
          ultima_movimentacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          id?: string
          nivel?: string
          pontos_expiram_em?: string | null
          ranking_publico?: boolean
          saldo?: number
          total_acumulado?: number
          total_resgatado?: number
          ultima_movimentacao?: string | null
          updated_at?: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          id?: string
          nivel?: string
          pontos_expiram_em?: string | null
          ranking_publico?: boolean
          saldo?: number
          total_acumulado?: number
          total_resgatado?: number
          ultima_movimentacao?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clube_pontos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clube_pontos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      clube_ranking_snapshots: {
        Row: {
          aluno_id: string
          created_at: string
          id: string
          periodo: string
          pontos_periodo: number
          posicao: number | null
          referencia: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          id?: string
          periodo: string
          pontos_periodo?: number
          posicao?: number | null
          referencia: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          id?: string
          periodo?: string
          pontos_periodo?: number
          posicao?: number | null
          referencia?: string
        }
        Relationships: [
          {
            foreignKeyName: "clube_ranking_snapshots_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clube_ranking_snapshots_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      clube_recompensas: {
        Row: {
          ativo: boolean
          created_at: string
          custo_agregador: number | null
          custo_max: number | null
          custo_pontos: number
          custo_power: number | null
          custo_pro: number | null
          custo_start: number | null
          custo_start_plus: number | null
          descricao: string | null
          estoque: number | null
          icone: string | null
          id: string
          limite_mensal: number | null
          nome: string
          planos_elegiveis: string[] | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          custo_agregador?: number | null
          custo_max?: number | null
          custo_pontos: number
          custo_power?: number | null
          custo_pro?: number | null
          custo_start?: number | null
          custo_start_plus?: number | null
          descricao?: string | null
          estoque?: number | null
          icone?: string | null
          id?: string
          limite_mensal?: number | null
          nome: string
          planos_elegiveis?: string[] | null
          tipo?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          custo_agregador?: number | null
          custo_max?: number | null
          custo_pontos?: number
          custo_power?: number | null
          custo_pro?: number | null
          custo_start?: number | null
          custo_start_plus?: number | null
          descricao?: string | null
          estoque?: number | null
          icone?: string | null
          id?: string
          limite_mensal?: number | null
          nome?: string
          planos_elegiveis?: string[] | null
          tipo?: string
        }
        Relationships: []
      }
      clube_regras_pontuacao: {
        Row: {
          acao: string
          ativo: boolean
          created_at: string
          id: string
          label: string
          pontos: number
          unica_vez: boolean
        }
        ComputedFields: never
        Insert: {
          acao: string
          ativo?: boolean
          created_at?: string
          id?: string
          label: string
          pontos?: number
          unica_vez?: boolean
        }
        Update: {
          acao?: string
          ativo?: boolean
          created_at?: string
          id?: string
          label?: string
          pontos?: number
          unica_vez?: boolean
        }
        Relationships: []
      }
      clube_resgates: {
        Row: {
          aluno_id: string
          aprovado_em: string | null
          aprovado_por: string | null
          created_at: string
          id: string
          observacoes: string | null
          pontos_utilizados: number
          recompensa_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          aprovado_em?: string | null
          aprovado_por?: string | null
          created_at?: string
          id?: string
          observacoes?: string | null
          pontos_utilizados: number
          recompensa_id: string
          status?: string
        }
        Update: {
          aluno_id?: string
          aprovado_em?: string | null
          aprovado_por?: string | null
          created_at?: string
          id?: string
          observacoes?: string | null
          pontos_utilizados?: number
          recompensa_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "clube_resgates_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clube_resgates_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "clube_resgates_recompensa_id_fkey"
            columns: ["recompensa_id"]
            isOneToOne: false
            referencedRelation: "clube_recompensas"
            referencedColumns: ["id"]
          },
        ]
      }
      cobranca_tentativas: {
        Row: {
          canal: string
          created_at: string
          criado_por: string | null
          id: string
          observacao: string | null
          parcela_id: string
          resultado: string | null
        }
        ComputedFields: never
        Insert: {
          canal: string
          created_at?: string
          criado_por?: string | null
          id?: string
          observacao?: string | null
          parcela_id: string
          resultado?: string | null
        }
        Update: {
          canal?: string
          created_at?: string
          criado_por?: string | null
          id?: string
          observacao?: string | null
          parcela_id?: string
          resultado?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cobranca_tentativas_parcela_id_fkey"
            columns: ["parcela_id"]
            isOneToOne: false
            referencedRelation: "pagamento_parcelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobranca_tentativas_parcela_id_fkey"
            columns: ["parcela_id"]
            isOneToOne: false
            referencedRelation: "v_financeiro_aberto"
            referencedColumns: ["parcela_id"]
          },
          {
            foreignKeyName: "cobranca_tentativas_parcela_id_fkey"
            columns: ["parcela_id"]
            isOneToOne: false
            referencedRelation: "v_financeiro_recebimentos"
            referencedColumns: ["parcela_id"]
          },
        ]
      }
      cobrancas: {
        Row: {
          aluno_id: string
          bandeira: string | null
          composicao: Json | null
          comprovante_url: string | null
          contrato_id: string
          created_at: string
          data_pagamento: string | null
          data_vencimento: string
          descricao: string | null
          forma_pagamento: string
          gateway: string | null
          id: string
          meio_registro: string
          mensalidade_2027_id: string | null
          motivo_recusa: string | null
          numero_ciclo: number
          origem: string | null
          parcelas_cartao: number | null
          pix_aut_grupo_id: string | null
          proxima_tentativa_em: string | null
          registrado_por: string | null
          status: string
          tentativas: number
          tid: string | null
          ultima_tentativa_em: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          bandeira?: string | null
          composicao?: Json | null
          comprovante_url?: string | null
          contrato_id: string
          created_at?: string
          data_pagamento?: string | null
          data_vencimento: string
          descricao?: string | null
          forma_pagamento: string
          gateway?: string | null
          id?: string
          meio_registro?: string
          mensalidade_2027_id?: string | null
          motivo_recusa?: string | null
          numero_ciclo: number
          origem?: string | null
          parcelas_cartao?: number | null
          pix_aut_grupo_id?: string | null
          proxima_tentativa_em?: string | null
          registrado_por?: string | null
          status?: string
          tentativas?: number
          tid?: string | null
          ultima_tentativa_em?: string | null
          valor: number
        }
        Update: {
          aluno_id?: string
          bandeira?: string | null
          composicao?: Json | null
          comprovante_url?: string | null
          contrato_id?: string
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string
          descricao?: string | null
          forma_pagamento?: string
          gateway?: string | null
          id?: string
          meio_registro?: string
          mensalidade_2027_id?: string | null
          motivo_recusa?: string | null
          numero_ciclo?: number
          origem?: string | null
          parcelas_cartao?: number | null
          pix_aut_grupo_id?: string | null
          proxima_tentativa_em?: string | null
          registrado_por?: string | null
          status?: string
          tentativas?: number
          tid?: string | null
          ultima_tentativa_em?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "cobrancas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobrancas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "cobrancas_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobrancas_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "vw_contratos_vencendo"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "cobrancas_pix_aut_grupo_id_fkey"
            columns: ["pix_aut_grupo_id"]
            isOneToOne: false
            referencedRelation: "pix_aut_grupos"
            referencedColumns: ["id"]
          },
        ]
      }
      comissionamento_config: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          meta_minima: number
          regras_json: NonNullable<Json>
          tipo: Database["public"]["Enums"]["comissao_tipo"]
          updated_at: string
          updated_by: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          meta_minima?: number
          regras_json?: NonNullable<Json>
          tipo: Database["public"]["Enums"]["comissao_tipo"]
          updated_at?: string
          updated_by?: string | null
          valor?: number
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          meta_minima?: number
          regras_json?: NonNullable<Json>
          tipo?: Database["public"]["Enums"]["comissao_tipo"]
          updated_at?: string
          updated_by?: string | null
          valor?: number
        }
        Relationships: []
      }
      comissionamento_pendencias: {
        Row: {
          agenda_id: string | null
          aluno_id: string | null
          avaliacao_id: string | null
          comissionamento_id: string | null
          concluido: boolean
          concluido_em: string | null
          created_at: string
          descricao: string | null
          id: string
          profissional_id: string
          responsavel_id: string | null
          tipo_pendencia: Database["public"]["Enums"]["comissao_pendencia_tipo"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agenda_id?: string | null
          aluno_id?: string | null
          avaliacao_id?: string | null
          comissionamento_id?: string | null
          concluido?: boolean
          concluido_em?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          profissional_id: string
          responsavel_id?: string | null
          tipo_pendencia: Database["public"]["Enums"]["comissao_pendencia_tipo"]
          updated_at?: string
        }
        Update: {
          agenda_id?: string | null
          aluno_id?: string | null
          avaliacao_id?: string | null
          comissionamento_id?: string | null
          concluido?: boolean
          concluido_em?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          profissional_id?: string
          responsavel_id?: string | null
          tipo_pendencia?: Database["public"]["Enums"]["comissao_pendencia_tipo"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "comissionamento_pendencias_comissionamento_id_fkey"
            columns: ["comissionamento_id"]
            isOneToOne: false
            referencedRelation: "comissionamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      comissionamentos: {
        Row: {
          aluno_id: string | null
          aprovado_por: string | null
          comprovante_url: string | null
          created_at: string
          data_pagamento: string | null
          data_referencia: string
          descricao: string | null
          id: string
          observacoes: string | null
          origem_id: string | null
          origem_tabela: string | null
          profissional_id: string
          status: Database["public"]["Enums"]["comissao_status"]
          tipo: Database["public"]["Enums"]["comissao_tipo"]
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          aprovado_por?: string | null
          comprovante_url?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_referencia?: string
          descricao?: string | null
          id?: string
          observacoes?: string | null
          origem_id?: string | null
          origem_tabela?: string | null
          profissional_id: string
          status?: Database["public"]["Enums"]["comissao_status"]
          tipo: Database["public"]["Enums"]["comissao_tipo"]
          updated_at?: string
          valor?: number
        }
        Update: {
          aluno_id?: string | null
          aprovado_por?: string | null
          comprovante_url?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_referencia?: string
          descricao?: string | null
          id?: string
          observacoes?: string | null
          origem_id?: string | null
          origem_tabela?: string | null
          profissional_id?: string
          status?: Database["public"]["Enums"]["comissao_status"]
          tipo?: Database["public"]["Enums"]["comissao_tipo"]
          updated_at?: string
          valor?: number
        }
        Relationships: []
      }
      comunidade_clube_membros: {
        Row: {
          aluno_id: string
          clube_id: string
          entrou_em: string
          id: string
          papel: string
          saiu_em: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          clube_id: string
          entrou_em?: string
          id?: string
          papel?: string
          saiu_em?: string | null
        }
        Update: {
          aluno_id?: string
          clube_id?: string
          entrou_em?: string
          id?: string
          papel?: string
          saiu_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comunidade_clube_membros_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comunidade_clube_membros_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "comunidade_clube_membros_clube_id_fkey"
            columns: ["clube_id"]
            isOneToOne: false
            referencedRelation: "comunidade_clubes"
            referencedColumns: ["id"]
          },
        ]
      }
      comunidade_clubes: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          capa_url: string | null
          created_at: string
          criador_aluno_id: string | null
          descricao: string | null
          id: string
          modalidade: string
          motivo_recusa: string | null
          nome: string
          status: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          capa_url?: string | null
          created_at?: string
          criador_aluno_id?: string | null
          descricao?: string | null
          id?: string
          modalidade?: string
          motivo_recusa?: string | null
          nome: string
          status?: string
          tipo?: string
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          capa_url?: string | null
          created_at?: string
          criador_aluno_id?: string | null
          descricao?: string | null
          id?: string
          modalidade?: string
          motivo_recusa?: string | null
          nome?: string
          status?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "comunidade_clubes_criador_aluno_id_fkey"
            columns: ["criador_aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comunidade_clubes_criador_aluno_id_fkey"
            columns: ["criador_aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      comunidade_consentimentos: {
        Row: {
          aceito_em: string
          aluno_id: string
          id: string
          revogado_em: string | null
          suspenso_em: string | null
          suspenso_por: string | null
          versao_termo: string
        }
        ComputedFields: never
        Insert: {
          aceito_em?: string
          aluno_id: string
          id?: string
          revogado_em?: string | null
          suspenso_em?: string | null
          suspenso_por?: string | null
          versao_termo: string
        }
        Update: {
          aceito_em?: string
          aluno_id?: string
          id?: string
          revogado_em?: string | null
          suspenso_em?: string | null
          suspenso_por?: string | null
          versao_termo?: string
        }
        Relationships: [
          {
            foreignKeyName: "comunidade_consentimentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comunidade_consentimentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      comunidade_feed_denuncias: {
        Row: {
          aluno_id: string
          created_at: string
          id: string
          motivo: string
          post_id: string
          resolvido_em: string | null
          resolvido_por: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          id?: string
          motivo: string
          post_id: string
          resolvido_em?: string | null
          resolvido_por?: string | null
        }
        Update: {
          aluno_id?: string
          created_at?: string
          id?: string
          motivo?: string
          post_id?: string
          resolvido_em?: string | null
          resolvido_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comunidade_feed_denuncias_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comunidade_feed_denuncias_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "comunidade_feed_denuncias_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "comunidade_feed_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      comunidade_feed_posts: {
        Row: {
          aluno_id: string
          audiencia: string
          created_at: string
          expira_em: string
          foto_path: string | null
          id: string
          moderado_em: string | null
          moderado_por: string | null
          payload: NonNullable<Json>
          referencia_id: string
          referencia_tipo: string
          status: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          audiencia?: string
          created_at?: string
          expira_em?: string
          foto_path?: string | null
          id?: string
          moderado_em?: string | null
          moderado_por?: string | null
          payload?: NonNullable<Json>
          referencia_id: string
          referencia_tipo: string
          status: string
          tipo: string
        }
        Update: {
          aluno_id?: string
          audiencia?: string
          created_at?: string
          expira_em?: string
          foto_path?: string | null
          id?: string
          moderado_em?: string | null
          moderado_por?: string | null
          payload?: NonNullable<Json>
          referencia_id?: string
          referencia_tipo?: string
          status?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "comunidade_feed_posts_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comunidade_feed_posts_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      comunidade_feed_reacoes: {
        Row: {
          aluno_id: string
          created_at: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          post_id: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comunidade_feed_reacoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comunidade_feed_reacoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "comunidade_feed_reacoes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "comunidade_feed_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      conciliacao_avisos: {
        Row: {
          created_at: string
          movimento_id: string
          notificacao_id: string | null
          resolvido_em: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          movimento_id: string
          notificacao_id?: string | null
          resolvido_em?: string | null
        }
        Update: {
          created_at?: string
          movimento_id?: string
          notificacao_id?: string | null
          resolvido_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conciliacao_avisos_movimento_id_fkey"
            columns: ["movimento_id"]
            isOneToOne: true
            referencedRelation: "inter_extrato_movimentos"
            referencedColumns: ["id"]
          },
        ]
      }
      conciliacao_saida_itens: {
        Row: {
          ativo: boolean
          conciliacao_id: string
          created_at: string
          descricao: string | null
          despesa_id: string | null
          id: string
          marcou_conciliado: boolean
          tipo: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          conciliacao_id: string
          created_at?: string
          descricao?: string | null
          despesa_id?: string | null
          id?: string
          marcou_conciliado?: boolean
          tipo?: string
          valor: number
        }
        Update: {
          ativo?: boolean
          conciliacao_id?: string
          created_at?: string
          descricao?: string | null
          despesa_id?: string | null
          id?: string
          marcou_conciliado?: boolean
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "conciliacao_saida_itens_conciliacao_id_fkey"
            columns: ["conciliacao_id"]
            isOneToOne: false
            referencedRelation: "conciliacoes_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conciliacao_saida_itens_despesa_id_fkey"
            columns: ["despesa_id"]
            isOneToOne: false
            referencedRelation: "despesas"
            referencedColumns: ["id"]
          },
        ]
      }
      conciliacoes_bancarias: {
        Row: {
          confianca: string
          created_at: string
          criado_por: string | null
          desfeito: boolean
          id: string
          motivo: string | null
          movimento_id: string
          registro_id: string
          tabela_origem: string
          tipo_match: string
          valor_anterior: number | null
        }
        ComputedFields: never
        Insert: {
          confianca: string
          created_at?: string
          criado_por?: string | null
          desfeito?: boolean
          id?: string
          motivo?: string | null
          movimento_id: string
          registro_id: string
          tabela_origem: string
          tipo_match: string
          valor_anterior?: number | null
        }
        Update: {
          confianca?: string
          created_at?: string
          criado_por?: string | null
          desfeito?: boolean
          id?: string
          motivo?: string | null
          movimento_id?: string
          registro_id?: string
          tabela_origem?: string
          tipo_match?: string
          valor_anterior?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "conciliacoes_bancarias_movimento_id_fkey"
            columns: ["movimento_id"]
            isOneToOne: false
            referencedRelation: "inter_extrato_movimentos"
            referencedColumns: ["id"]
          },
        ]
      }
      consumo_servicos: {
        Row: {
          agenda_id: string | null
          aluno_id: string
          contrato_id: string | null
          created_at: string
          data_consumo: string
          id: string
          observacoes: string | null
          plano_id: string
          quantidade: number
          registrado_por: string
          tipo_registro: string
          tipo_servico: string
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          agenda_id?: string | null
          aluno_id: string
          contrato_id?: string | null
          created_at?: string
          data_consumo?: string
          id?: string
          observacoes?: string | null
          plano_id: string
          quantidade?: number
          registrado_por: string
          tipo_registro?: string
          tipo_servico: string
          valor_unitario?: number
        }
        Update: {
          agenda_id?: string | null
          aluno_id?: string
          contrato_id?: string | null
          created_at?: string
          data_consumo?: string
          id?: string
          observacoes?: string | null
          plano_id?: string
          quantidade?: number
          registrado_por?: string
          tipo_registro?: string
          tipo_servico?: string
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "consumo_servicos_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "agenda_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consumo_servicos_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "v_servicos_agenda"
            referencedColumns: ["agenda_id"]
          },
          {
            foreignKeyName: "consumo_servicos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consumo_servicos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "consumo_servicos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consumo_servicos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "vw_contratos_vencendo"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "consumo_servicos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consumo_servicos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "v_planos_base"
            referencedColumns: ["plano_id"]
          },
        ]
      }
      contrato_templates: {
        Row: {
          ativo: boolean
          conteudo: string
          created_at: string
          criado_por: string | null
          forma_pagamento: string
          id: string
          nome: string
          plano_tipo: string
          updated_at: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          conteudo: string
          created_at?: string
          criado_por?: string | null
          forma_pagamento: string
          id?: string
          nome: string
          plano_tipo: string
          updated_at?: string
          versao?: number
        }
        Update: {
          ativo?: boolean
          conteudo?: string
          created_at?: string
          criado_por?: string | null
          forma_pagamento?: string
          id?: string
          nome?: string
          plano_tipo?: string
          updated_at?: string
          versao?: number
        }
        Relationships: []
      }
      contratos: {
        Row: {
          aluno_id: string
          cartao_token_id: string | null
          catalogo_id: string | null
          created_at: string
          creditos_total: number | null
          criado_por: string | null
          data_cancelamento: string | null
          data_fim: string | null
          data_inicio: string
          data_renovacao: string | null
          forma_pagamento: string
          frequencia_semanal: number | null
          id: string
          indice_reajuste: string | null
          motivo_cancelamento: string | null
          multa_percentual: number | null
          notificacao_30d_enviada: boolean
          observacoes: string | null
          parcelas: number
          percentual_reajuste: number | null
          plano_id: string | null
          plano_tipo: string
          servicos_inclusos: Json | null
          status: string
          taxa_recorrencia: number
          updated_at: string
          valor_base: number
          valor_cobrado: number
          vigencia_tipo: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          cartao_token_id?: string | null
          catalogo_id?: string | null
          created_at?: string
          creditos_total?: number | null
          criado_por?: string | null
          data_cancelamento?: string | null
          data_fim?: string | null
          data_inicio: string
          data_renovacao?: string | null
          forma_pagamento: string
          frequencia_semanal?: number | null
          id?: string
          indice_reajuste?: string | null
          motivo_cancelamento?: string | null
          multa_percentual?: number | null
          notificacao_30d_enviada?: boolean
          observacoes?: string | null
          parcelas?: number
          percentual_reajuste?: number | null
          plano_id?: string | null
          plano_tipo: string
          servicos_inclusos?: Json | null
          status?: string
          taxa_recorrencia?: number
          updated_at?: string
          valor_base: number
          valor_cobrado: number
          vigencia_tipo: string
        }
        Update: {
          aluno_id?: string
          cartao_token_id?: string | null
          catalogo_id?: string | null
          created_at?: string
          creditos_total?: number | null
          criado_por?: string | null
          data_cancelamento?: string | null
          data_fim?: string | null
          data_inicio?: string
          data_renovacao?: string | null
          forma_pagamento?: string
          frequencia_semanal?: number | null
          id?: string
          indice_reajuste?: string | null
          motivo_cancelamento?: string | null
          multa_percentual?: number | null
          notificacao_30d_enviada?: boolean
          observacoes?: string | null
          parcelas?: number
          percentual_reajuste?: number | null
          plano_id?: string | null
          plano_tipo?: string
          servicos_inclusos?: Json | null
          status?: string
          taxa_recorrencia?: number
          updated_at?: string
          valor_base?: number
          valor_cobrado?: number
          vigencia_tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "contratos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "contratos_cartao_token_id_fkey"
            columns: ["cartao_token_id"]
            isOneToOne: false
            referencedRelation: "cartoes_salvos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "planos_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "v_planos_base"
            referencedColumns: ["plano_id"]
          },
        ]
      }
      contratos_documentos: {
        Row: {
          aceite: boolean
          aluno_id: string
          assinatura: string | null
          conteudo_gerado: string
          contrato_id: string
          created_at: string
          data_aceite: string | null
          formato_aceite: string | null
          hash_texto: string | null
          id: string
          ip_aceite: string | null
          origem: string | null
          proposta_id: string | null
          regulamento_versao: number
          template_id: string | null
          template_versao: number
          user_agent: string | null
          variaveis_utilizadas: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          aceite?: boolean
          aluno_id: string
          assinatura?: string | null
          conteudo_gerado: string
          contrato_id: string
          created_at?: string
          data_aceite?: string | null
          formato_aceite?: string | null
          hash_texto?: string | null
          id?: string
          ip_aceite?: string | null
          origem?: string | null
          proposta_id?: string | null
          regulamento_versao: number
          template_id?: string | null
          template_versao: number
          user_agent?: string | null
          variaveis_utilizadas?: NonNullable<Json>
        }
        Update: {
          aceite?: boolean
          aluno_id?: string
          assinatura?: string | null
          conteudo_gerado?: string
          contrato_id?: string
          created_at?: string
          data_aceite?: string | null
          formato_aceite?: string | null
          hash_texto?: string | null
          id?: string
          ip_aceite?: string | null
          origem?: string | null
          proposta_id?: string | null
          regulamento_versao?: number
          template_id?: string | null
          template_versao?: number
          user_agent?: string | null
          variaveis_utilizadas?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "contratos_documentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_documentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "contratos_documentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_documentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "vw_contratos_vencendo"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "contratos_documentos_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "contrato_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      corrida_bonus_semestral_usos: {
        Row: {
          created_at: string
          dentro_do_limite: boolean
          venda_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dentro_do_limite: boolean
          venda_id: string
        }
        Update: {
          created_at?: string
          dentro_do_limite?: boolean
          venda_id?: string
        }
        Relationships: []
      }
      corrida_campanha_itens: {
        Row: {
          ativo: boolean
          condicao: string | null
          created_at: string
          descricao: string | null
          distancia: string | null
          id: string
          imagem_url: string | null
          isento: boolean
          nivel: string | null
          prova_nome: string | null
          rota: string | null
          tier: string | null
          tipo: string
          updated_at: string
          vagas_totais: number | null
          vagas_utilizadas: number
          valido_ate: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          condicao?: string | null
          created_at?: string
          descricao?: string | null
          distancia?: string | null
          id?: string
          imagem_url?: string | null
          isento?: boolean
          nivel?: string | null
          prova_nome?: string | null
          rota?: string | null
          tier?: string | null
          tipo: string
          updated_at?: string
          vagas_totais?: number | null
          vagas_utilizadas?: number
          valido_ate?: string
          valor?: number
        }
        Update: {
          ativo?: boolean
          condicao?: string | null
          created_at?: string
          descricao?: string | null
          distancia?: string | null
          id?: string
          imagem_url?: string | null
          isento?: boolean
          nivel?: string | null
          prova_nome?: string | null
          rota?: string | null
          tier?: string | null
          tipo?: string
          updated_at?: string
          vagas_totais?: number | null
          vagas_utilizadas?: number
          valido_ate?: string
          valor?: number
        }
        Relationships: []
      }
      corrida_inscricoes_prova: {
        Row: {
          aceite_inscricao: boolean | null
          aceite_termo_aptidao: boolean | null
          aluno_id: string | null
          bairro: string
          camiseta_mipoa: string | null
          camiseta_nb: string | null
          cep: string
          cidade: string
          como_soube: string | null
          complemento: string | null
          cpf_encrypted: string
          cpf_hash: string
          cpf_ultimos3: string
          created_at: string
          data_nascimento: string
          email: string
          id: string
          inscricao_prova_completa: boolean
          local_nascimento: string | null
          logradouro: string
          marca_tenis: string | null
          nb_aceite_regulamento: boolean | null
          nb_apelido_peito: string | null
          nb_camiseta: string | null
          nb_nome_emergencia: string | null
          nb_pace: string | null
          nb_telefone_emergencia: string | null
          nome: string
          numero: string
          participou_mipoa_2026: boolean | null
          participou_nb_2026: boolean | null
          pedido_resumo: NonNullable<Json>
          provas: NonNullable<Json>
          ritmo_corrida: string | null
          rota: string
          sobrenome: string
          status: string
          telefone: string
          uf: string
          updated_at: string
          venda_id: string | null
        }
        ComputedFields: never
        Insert: {
          aceite_inscricao?: boolean | null
          aceite_termo_aptidao?: boolean | null
          aluno_id?: string | null
          bairro?: string
          camiseta_mipoa?: string | null
          camiseta_nb?: string | null
          cep?: string
          cidade?: string
          como_soube?: string | null
          complemento?: string | null
          cpf_encrypted: string
          cpf_hash: string
          cpf_ultimos3: string
          created_at?: string
          data_nascimento: string
          email: string
          id?: string
          inscricao_prova_completa?: boolean
          local_nascimento?: string | null
          logradouro?: string
          marca_tenis?: string | null
          nb_aceite_regulamento?: boolean | null
          nb_apelido_peito?: string | null
          nb_camiseta?: string | null
          nb_nome_emergencia?: string | null
          nb_pace?: string | null
          nb_telefone_emergencia?: string | null
          nome: string
          numero?: string
          participou_mipoa_2026?: boolean | null
          participou_nb_2026?: boolean | null
          pedido_resumo: NonNullable<Json>
          provas: NonNullable<Json>
          ritmo_corrida?: string | null
          rota: string
          sobrenome: string
          status?: string
          telefone: string
          uf?: string
          updated_at?: string
          venda_id?: string | null
        }
        Update: {
          aceite_inscricao?: boolean | null
          aceite_termo_aptidao?: boolean | null
          aluno_id?: string | null
          bairro?: string
          camiseta_mipoa?: string | null
          camiseta_nb?: string | null
          cep?: string
          cidade?: string
          como_soube?: string | null
          complemento?: string | null
          cpf_encrypted?: string
          cpf_hash?: string
          cpf_ultimos3?: string
          created_at?: string
          data_nascimento?: string
          email?: string
          id?: string
          inscricao_prova_completa?: boolean
          local_nascimento?: string | null
          logradouro?: string
          marca_tenis?: string | null
          nb_aceite_regulamento?: boolean | null
          nb_apelido_peito?: string | null
          nb_camiseta?: string | null
          nb_nome_emergencia?: string | null
          nb_pace?: string | null
          nb_telefone_emergencia?: string | null
          nome?: string
          numero?: string
          participou_mipoa_2026?: boolean | null
          participou_nb_2026?: boolean | null
          pedido_resumo?: NonNullable<Json>
          provas?: NonNullable<Json>
          ritmo_corrida?: string | null
          rota?: string
          sobrenome?: string
          status?: string
          telefone?: string
          uf?: string
          updated_at?: string
          venda_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "corrida_inscricoes_prova_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corrida_inscricoes_prova_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "corrida_inscricoes_prova_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_cancelamentos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "corrida_inscricoes_prova_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_vendas_resumo"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "corrida_inscricoes_prova_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corrida_inscricoes_prova_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_servicos"
            referencedColumns: ["venda_id"]
          },
        ]
      }
      credenciais_facial: {
        Row: {
          aluno_id: string
          created_at: string
          device_user_id: number
          foto_origem: string | null
          foto_path: string | null
          id: string
          sincronizado_em: string | null
          status: string
          ultimo_erro: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          device_user_id?: number
          foto_origem?: string | null
          foto_path?: string | null
          id?: string
          sincronizado_em?: string | null
          status?: string
          ultimo_erro?: string | null
          updated_at?: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          device_user_id?: number
          foto_origem?: string | null
          foto_path?: string | null
          id?: string
          sincronizado_em?: string | null
          status?: string
          ultimo_erro?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "credenciais_facial_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credenciais_facial_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      creditos_aluno: {
        Row: {
          aluno_id: string
          atividade: string
          ativo: boolean
          competencia: string | null
          created_at: string
          data_validade: string | null
          id: string
          ilimitado: boolean
          origem_id: string | null
          origem_tipo: Database["public"]["Enums"]["venda_tipo"]
          quantidade_inicial: number
          quantidade_usada: number
          reposicao_pct: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          atividade: string
          ativo?: boolean
          competencia?: string | null
          created_at?: string
          data_validade?: string | null
          id?: string
          ilimitado?: boolean
          origem_id?: string | null
          origem_tipo: Database["public"]["Enums"]["venda_tipo"]
          quantidade_inicial?: number
          quantidade_usada?: number
          reposicao_pct?: number | null
          updated_at?: string
        }
        Update: {
          aluno_id?: string
          atividade?: string
          ativo?: boolean
          competencia?: string | null
          created_at?: string
          data_validade?: string | null
          id?: string
          ilimitado?: boolean
          origem_id?: string | null
          origem_tipo?: Database["public"]["Enums"]["venda_tipo"]
          quantidade_inicial?: number
          quantidade_usada?: number
          reposicao_pct?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "creditos_aluno_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creditos_aluno_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      creditos_movimentos: {
        Row: {
          agenda_id: string | null
          consumo_id: string | null
          credito_id: string
          data: string
          id: string
          observacao: string | null
          quantidade: number
          registrado_por: string | null
          tipo: Database["public"]["Enums"]["credito_movimento_tipo"]
        }
        ComputedFields: never
        Insert: {
          agenda_id?: string | null
          consumo_id?: string | null
          credito_id: string
          data?: string
          id?: string
          observacao?: string | null
          quantidade: number
          registrado_por?: string | null
          tipo: Database["public"]["Enums"]["credito_movimento_tipo"]
        }
        Update: {
          agenda_id?: string | null
          consumo_id?: string | null
          credito_id?: string
          data?: string
          id?: string
          observacao?: string | null
          quantidade?: number
          registrado_por?: string | null
          tipo?: Database["public"]["Enums"]["credito_movimento_tipo"]
        }
        Relationships: [
          {
            foreignKeyName: "creditos_movimentos_credito_id_fkey"
            columns: ["credito_id"]
            isOneToOne: false
            referencedRelation: "creditos_aluno"
            referencedColumns: ["id"]
          },
        ]
      }
      creditos_transferencias: {
        Row: {
          aluno_id: string
          automatico: boolean
          created_at: string
          credito_destino_id: string
          credito_origem_id: string
          id: string
          percentual: number
          quantidade: number
          registrado_por: string | null
          saldo_origem: number
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          automatico?: boolean
          created_at?: string
          credito_destino_id: string
          credito_origem_id: string
          id?: string
          percentual: number
          quantidade: number
          registrado_por?: string | null
          saldo_origem: number
        }
        Update: {
          aluno_id?: string
          automatico?: boolean
          created_at?: string
          credito_destino_id?: string
          credito_origem_id?: string
          id?: string
          percentual?: number
          quantidade?: number
          registrado_por?: string | null
          saldo_origem?: number
        }
        Relationships: [
          {
            foreignKeyName: "creditos_transferencias_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creditos_transferencias_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "creditos_transferencias_credito_destino_id_fkey"
            columns: ["credito_destino_id"]
            isOneToOne: false
            referencedRelation: "creditos_aluno"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creditos_transferencias_credito_origem_id_fkey"
            columns: ["credito_origem_id"]
            isOneToOne: true
            referencedRelation: "creditos_aluno"
            referencedColumns: ["id"]
          },
        ]
      }
      despesas: {
        Row: {
          categoria_id: string | null
          conciliado: boolean
          conta_bancaria: string | null
          created_at: string
          created_by: string | null
          data_competencia: string
          data_pagamento: string | null
          descricao: string
          forma_pagamento: string | null
          fornecedor_id: string | null
          grupo_recorrencia_id: string | null
          guia_numero: string | null
          guia_tipo: string | null
          guia_vencimento: string | null
          id: string
          observacao: string | null
          origem: string
          origem_id: string | null
          origem_tabela: string | null
          parcela_atual: number | null
          parcela_total: number | null
          pix_codigo_solicitacao: string | null
          pix_copia_cola: string | null
          pix_data_agendada: string | null
          pix_erro: string | null
          pix_status: string | null
          recorrente: boolean
          status: string
          tipo: string
          updated_at: string
          updated_by: string | null
          valor: number
          valor_liquido_previsto: number | null
          valor_pago: number | null
        }
        ComputedFields: never
        Insert: {
          categoria_id?: string | null
          conciliado?: boolean
          conta_bancaria?: string | null
          created_at?: string
          created_by?: string | null
          data_competencia: string
          data_pagamento?: string | null
          descricao: string
          forma_pagamento?: string | null
          fornecedor_id?: string | null
          grupo_recorrencia_id?: string | null
          guia_numero?: string | null
          guia_tipo?: string | null
          guia_vencimento?: string | null
          id?: string
          observacao?: string | null
          origem?: string
          origem_id?: string | null
          origem_tabela?: string | null
          parcela_atual?: number | null
          parcela_total?: number | null
          pix_codigo_solicitacao?: string | null
          pix_copia_cola?: string | null
          pix_data_agendada?: string | null
          pix_erro?: string | null
          pix_status?: string | null
          recorrente?: boolean
          status?: string
          tipo: string
          updated_at?: string
          updated_by?: string | null
          valor: number
          valor_liquido_previsto?: number | null
          valor_pago?: number | null
        }
        Update: {
          categoria_id?: string | null
          conciliado?: boolean
          conta_bancaria?: string | null
          created_at?: string
          created_by?: string | null
          data_competencia?: string
          data_pagamento?: string | null
          descricao?: string
          forma_pagamento?: string | null
          fornecedor_id?: string | null
          grupo_recorrencia_id?: string | null
          guia_numero?: string | null
          guia_tipo?: string | null
          guia_vencimento?: string | null
          id?: string
          observacao?: string | null
          origem?: string
          origem_id?: string | null
          origem_tabela?: string | null
          parcela_atual?: number | null
          parcela_total?: number | null
          pix_codigo_solicitacao?: string | null
          pix_copia_cola?: string | null
          pix_data_agendada?: string | null
          pix_erro?: string | null
          pix_status?: string | null
          recorrente?: boolean
          status?: string
          tipo?: string
          updated_at?: string
          updated_by?: string | null
          valor?: number
          valor_liquido_previsto?: number | null
          valor_pago?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "despesas_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "despesas_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "despesas_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      despesas_categorias: {
        Row: {
          ativo: boolean
          categoria_pai_id: string | null
          codigo: string | null
          created_at: string
          id: string
          nivel: string | null
          nome: string
          ordem: number | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria_pai_id?: string | null
          codigo?: string | null
          created_at?: string
          id?: string
          nivel?: string | null
          nome: string
          ordem?: number | null
          tipo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          categoria_pai_id?: string | null
          codigo?: string | null
          created_at?: string
          id?: string
          nivel?: string | null
          nome?: string
          ordem?: number | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "despesas_categorias_categoria_pai_id_fkey"
            columns: ["categoria_pai_id"]
            isOneToOne: false
            referencedRelation: "despesas_categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      equipe_calendar_tokens: {
        Row: {
          acessos_total: number
          criado_em: string
          id: string
          revogado_em: string | null
          revogado_por: string | null
          rl_contagem: number
          rl_janela: string | null
          token_hash: string
          ultimo_acesso_em: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acessos_total?: number
          criado_em?: string
          id?: string
          revogado_em?: string | null
          revogado_por?: string | null
          rl_contagem?: number
          rl_janela?: string | null
          token_hash: string
          ultimo_acesso_em?: string | null
          user_id: string
        }
        Update: {
          acessos_total?: number
          criado_em?: string
          id?: string
          revogado_em?: string | null
          revogado_por?: string | null
          rl_contagem?: number
          rl_janela?: string | null
          token_hash?: string
          ultimo_acesso_em?: string | null
          user_id?: string
        }
        Relationships: []
      }
      equipe_evento_avisos: {
        Row: {
          acao: string
          autor: string | null
          created_at: string
          destinos: NonNullable<Json>
          enviado_em: string | null
          erro: string | null
          evento_id: string | null
          id: string
          serie_id: string | null
          urgente: boolean
        }
        ComputedFields: never
        Insert: {
          acao: string
          autor?: string | null
          created_at?: string
          destinos?: NonNullable<Json>
          enviado_em?: string | null
          erro?: string | null
          evento_id?: string | null
          id?: string
          serie_id?: string | null
          urgente?: boolean
        }
        Update: {
          acao?: string
          autor?: string | null
          created_at?: string
          destinos?: NonNullable<Json>
          enviado_em?: string | null
          erro?: string | null
          evento_id?: string | null
          id?: string
          serie_id?: string | null
          urgente?: boolean
        }
        Relationships: []
      }
      equipe_evento_combinados: {
        Row: {
          created_at: string
          criado_por: string | null
          evento_id: string
          feito: boolean
          id: string
          prazo: string | null
          responsavel_id: string | null
          tarefa_id: string | null
          texto: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          evento_id: string
          feito?: boolean
          id?: string
          prazo?: string | null
          responsavel_id?: string | null
          tarefa_id?: string | null
          texto: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          evento_id?: string
          feito?: boolean
          id?: string
          prazo?: string | null
          responsavel_id?: string | null
          tarefa_id?: string | null
          texto?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipe_evento_combinados_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "equipe_eventos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipe_evento_combinados_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      equipe_evento_notas: {
        Row: {
          editado_em: string
          editado_por: string | null
          evento_id: string
          texto: string
        }
        ComputedFields: never
        Insert: {
          editado_em?: string
          editado_por?: string | null
          evento_id: string
          texto?: string
        }
        Update: {
          editado_em?: string
          editado_por?: string | null
          evento_id?: string
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipe_evento_notas_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: true
            referencedRelation: "equipe_eventos"
            referencedColumns: ["id"]
          },
        ]
      }
      equipe_evento_participantes: {
        Row: {
          evento_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          evento_id: string
          user_id: string
        }
        Update: {
          evento_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipe_evento_participantes_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "equipe_eventos"
            referencedColumns: ["id"]
          },
        ]
      }
      equipe_evento_tipos: {
        Row: {
          ativo: boolean
          cor: string
          created_at: string
          duracao_padrao_min: number
          envia_push: boolean
          id: string
          nome: string
          permite_notas: boolean
          sistema: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cor?: string
          created_at?: string
          duracao_padrao_min?: number
          envia_push?: boolean
          id?: string
          nome: string
          permite_notas?: boolean
          sistema?: boolean
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cor?: string
          created_at?: string
          duracao_padrao_min?: number
          envia_push?: boolean
          id?: string
          nome?: string
          permite_notas?: boolean
          sistema?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      equipe_eventos: {
        Row: {
          avisar_push: boolean
          created_at: string
          criado_por: string
          fim: string
          id: string
          incluir_lembrete: boolean
          inicio: string
          local: string | null
          pauta: string | null
          serie_ate: string | null
          serie_id: string | null
          serie_regra: string | null
          status: string
          tipo_id: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avisar_push?: boolean
          created_at?: string
          criado_por: string
          fim: string
          id?: string
          incluir_lembrete?: boolean
          inicio: string
          local?: string | null
          pauta?: string | null
          serie_ate?: string | null
          serie_id?: string | null
          serie_regra?: string | null
          status?: string
          tipo_id: string
          titulo: string
          updated_at?: string
        }
        Update: {
          avisar_push?: boolean
          created_at?: string
          criado_por?: string
          fim?: string
          id?: string
          incluir_lembrete?: boolean
          inicio?: string
          local?: string | null
          pauta?: string | null
          serie_ate?: string | null
          serie_id?: string | null
          serie_regra?: string | null
          status?: string
          tipo_id?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipe_eventos_tipo_id_fkey"
            columns: ["tipo_id"]
            isOneToOne: false
            referencedRelation: "equipe_evento_tipos"
            referencedColumns: ["id"]
          },
        ]
      }
      equipe_push_log: {
        Row: {
          corpo: string
          criado_em: string
          enviado_em: string | null
          enviar_apos: string
          erro: string | null
          gatilho: string
          id: string
          referencia: string
          status: string
          sucesso: boolean
          titulo: string
          url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          corpo?: string
          criado_em?: string
          enviado_em?: string | null
          enviar_apos?: string
          erro?: string | null
          gatilho: string
          id?: string
          referencia: string
          status?: string
          sucesso?: boolean
          titulo: string
          url?: string | null
          user_id: string
        }
        Update: {
          corpo?: string
          criado_em?: string
          enviado_em?: string | null
          enviar_apos?: string
          erro?: string | null
          gatilho?: string
          id?: string
          referencia?: string
          status?: string
          sucesso?: boolean
          titulo?: string
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      equipe_push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_used_at: string | null
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_used_at?: string | null
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_used_at?: string | null
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      equipe_servico_cores: {
        Row: {
          atividade: string
          cor: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atividade: string
          cor: string
          updated_at?: string
        }
        Update: {
          atividade?: string
          cor?: string
          updated_at?: string
        }
        Relationships: []
      }
      estoque_movimentos: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          motivo: string | null
          pedido_id: string | null
          quantidade: number
          tipo: string
          variante_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          motivo?: string | null
          pedido_id?: string | null
          quantidade: number
          tipo: string
          variante_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          motivo?: string | null
          pedido_id?: string | null
          quantidade?: number
          tipo?: string
          variante_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "estoque_movimentos_variante_id_fkey"
            columns: ["variante_id"]
            isOneToOne: false
            referencedRelation: "produtos_variantes"
            referencedColumns: ["id"]
          },
        ]
      }
      estornos_pix_site: {
        Row: {
          cobranca_id: string
          created_at: string
          created_by: string | null
          devolucao_id: string
          e2e_id: string | null
          id: string
          idempotency_key: string
          motivo: string | null
          proposta_id: string | null
          retorno: Json | null
          status: string
          txid: string | null
          updated_at: string
          valor_centavos: number
        }
        ComputedFields: never
        Insert: {
          cobranca_id: string
          created_at?: string
          created_by?: string | null
          devolucao_id: string
          e2e_id?: string | null
          id?: string
          idempotency_key: string
          motivo?: string | null
          proposta_id?: string | null
          retorno?: Json | null
          status?: string
          txid?: string | null
          updated_at?: string
          valor_centavos: number
        }
        Update: {
          cobranca_id?: string
          created_at?: string
          created_by?: string | null
          devolucao_id?: string
          e2e_id?: string | null
          id?: string
          idempotency_key?: string
          motivo?: string | null
          proposta_id?: string | null
          retorno?: Json | null
          status?: string
          txid?: string | null
          updated_at?: string
          valor_centavos?: number
        }
        Relationships: []
      }
      estornos_pix_venda: {
        Row: {
          created_at: string
          created_by: string | null
          credito_retirado: boolean | null
          credito_usado: number | null
          devolucao_id: string
          e2e_id: string | null
          id: string
          idempotency_key: string
          motivo: string | null
          retorno: Json | null
          status: string
          txid: string
          updated_at: string
          valor_centavos: number
          venda_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          credito_retirado?: boolean | null
          credito_usado?: number | null
          devolucao_id: string
          e2e_id?: string | null
          id?: string
          idempotency_key: string
          motivo?: string | null
          retorno?: Json | null
          status?: string
          txid: string
          updated_at?: string
          valor_centavos: number
          venda_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          credito_retirado?: boolean | null
          credito_usado?: number | null
          devolucao_id?: string
          e2e_id?: string | null
          id?: string
          idempotency_key?: string
          motivo?: string | null
          retorno?: Json | null
          status?: string
          txid?: string
          updated_at?: string
          valor_centavos?: number
          venda_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "estornos_pix_venda_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_cancelamentos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "estornos_pix_venda_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_vendas_resumo"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "estornos_pix_venda_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estornos_pix_venda_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_servicos"
            referencedColumns: ["venda_id"]
          },
        ]
      }
      eventos_fotos: {
        Row: {
          ativo: boolean
          capa_foto_id: string | null
          colecao_criada_em: string | null
          collection_id: string
          criado_em: string
          data: string
          id: string
          local: string
          nome: string
          retencao_dias: number
          retencao_executada_em: string | null
          slug: string
          texto_assinatura: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          capa_foto_id?: string | null
          colecao_criada_em?: string | null
          collection_id: string
          criado_em?: string
          data: string
          id?: string
          local?: string
          nome: string
          retencao_dias?: number
          retencao_executada_em?: string | null
          slug: string
          texto_assinatura?: string
        }
        Update: {
          ativo?: boolean
          capa_foto_id?: string | null
          colecao_criada_em?: string | null
          collection_id?: string
          criado_em?: string
          data?: string
          id?: string
          local?: string
          nome?: string
          retencao_dias?: number
          retencao_executada_em?: string | null
          slug?: string
          texto_assinatura?: string
        }
        Relationships: [
          {
            foreignKeyName: "eventos_fotos_capa_foto_id_fkey"
            columns: ["capa_foto_id"]
            isOneToOne: false
            referencedRelation: "fotos_evento"
            referencedColumns: ["id"]
          },
        ]
      }
      exercicio_articulacoes: {
        Row: {
          articulacao_key: string
          created_at: string
          created_by: string | null
          exercicio_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          articulacao_key: string
          created_at?: string
          created_by?: string | null
          exercicio_id: string
          id?: string
        }
        Update: {
          articulacao_key?: string
          created_at?: string
          created_by?: string | null
          exercicio_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercicio_articulacoes_exercicio_id_fkey"
            columns: ["exercicio_id"]
            isOneToOne: false
            referencedRelation: "exercicios_personalizados"
            referencedColumns: ["id"]
          },
        ]
      }
      exercicio_categorias: {
        Row: {
          categoria: string
          created_at: string
          grupo: string
          id: string
          ordem_categoria: number
          ordem_grupo: number
          ordem_sub: number
          sigla: string | null
          subcategoria: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          created_at?: string
          grupo: string
          id?: string
          ordem_categoria?: number
          ordem_grupo?: number
          ordem_sub?: number
          sigla?: string | null
          subcategoria: string
          updated_at?: string
        }
        Update: {
          categoria?: string
          created_at?: string
          grupo?: string
          id?: string
          ordem_categoria?: number
          ordem_grupo?: number
          ordem_sub?: number
          sigla?: string | null
          subcategoria?: string
          updated_at?: string
        }
        Relationships: []
      }
      exercicios_personalizados: {
        Row: {
          created_at: string
          criado_por: string
          grupos: NonNullable<Json>
          id: string
          nome: string
          ordem: number
          updated_at: string
          video_path: string | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por: string
          grupos?: NonNullable<Json>
          id?: string
          nome: string
          ordem?: number
          updated_at?: string
          video_path?: string | null
          video_url?: string | null
        }
        Update: {
          created_at?: string
          criado_por?: string
          grupos?: NonNullable<Json>
          id?: string
          nome?: string
          ordem?: number
          updated_at?: string
          video_path?: string | null
          video_url?: string | null
        }
        Relationships: []
      }
      facial_agente_status: {
        Row: {
          detalhe: Json | null
          dispositivo_online: boolean | null
          id: number
          ultimo_contato: string | null
          versao_agente: string | null
        }
        ComputedFields: never
        Insert: {
          detalhe?: Json | null
          dispositivo_online?: boolean | null
          id?: number
          ultimo_contato?: string | null
          versao_agente?: string | null
        }
        Update: {
          detalhe?: Json | null
          dispositivo_online?: boolean | null
          id?: number
          ultimo_contato?: string | null
          versao_agente?: string | null
        }
        Relationships: []
      }
      facial_config: {
        Row: {
          alerta_offline_min: number
          app_aluno_habilitado: boolean
          expediente_dias: number[]
          expediente_fim: string
          expediente_fim_sexta: string
          expediente_inicio: string
          id: number
          janela_antes_min: number
          modo_checkin: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alerta_offline_min?: number
          app_aluno_habilitado?: boolean
          expediente_dias?: number[]
          expediente_fim?: string
          expediente_fim_sexta?: string
          expediente_inicio?: string
          id?: number
          janela_antes_min?: number
          modo_checkin?: string
          updated_at?: string
        }
        Update: {
          alerta_offline_min?: number
          app_aluno_habilitado?: boolean
          expediente_dias?: number[]
          expediente_fim?: string
          expediente_fim_sexta?: string
          expediente_inicio?: string
          id?: number
          janela_antes_min?: number
          modo_checkin?: string
          updated_at?: string
        }
        Relationships: []
      }
      facial_consentimentos: {
        Row: {
          aceito: boolean
          aceito_em: string
          aceito_por: string | null
          aluno_id: string
          created_at: string
          id: string
          ip_aceite: string | null
          origem: string
          responsavel_cpf_hash: string | null
          responsavel_cpf_ultimos3: string | null
          responsavel_nome: string | null
          responsavel_parentesco: string | null
          revogado_em: string | null
          texto_termo: string | null
          tipo: string
          user_agent: string | null
          versao_termo: string
        }
        ComputedFields: never
        Insert: {
          aceito?: boolean
          aceito_em?: string
          aceito_por?: string | null
          aluno_id: string
          created_at?: string
          id?: string
          ip_aceite?: string | null
          origem: string
          responsavel_cpf_hash?: string | null
          responsavel_cpf_ultimos3?: string | null
          responsavel_nome?: string | null
          responsavel_parentesco?: string | null
          revogado_em?: string | null
          texto_termo?: string | null
          tipo: string
          user_agent?: string | null
          versao_termo: string
        }
        Update: {
          aceito?: boolean
          aceito_em?: string
          aceito_por?: string | null
          aluno_id?: string
          created_at?: string
          id?: string
          ip_aceite?: string | null
          origem?: string
          responsavel_cpf_hash?: string | null
          responsavel_cpf_ultimos3?: string | null
          responsavel_nome?: string | null
          responsavel_parentesco?: string | null
          revogado_em?: string | null
          texto_termo?: string | null
          tipo?: string
          user_agent?: string | null
          versao_termo?: string
        }
        Relationships: [
          {
            foreignKeyName: "facial_consentimentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facial_consentimentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      facial_eventos: {
        Row: {
          aluno_id: string | null
          aplicado: boolean
          bruto: Json | null
          created_at: string
          device_user_id: number | null
          evento_em: string
          id: string
          resultado: string
          treino_agendamento_id: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          aplicado?: boolean
          bruto?: Json | null
          created_at?: string
          device_user_id?: number | null
          evento_em: string
          id?: string
          resultado: string
          treino_agendamento_id?: string | null
        }
        Update: {
          aluno_id?: string | null
          aplicado?: boolean
          bruto?: Json | null
          created_at?: string
          device_user_id?: number | null
          evento_em?: string
          id?: string
          resultado?: string
          treino_agendamento_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "facial_eventos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facial_eventos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "facial_eventos_treino_agendamento_id_fkey"
            columns: ["treino_agendamento_id"]
            isOneToOne: false
            referencedRelation: "treino_agendamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      facial_fila: {
        Row: {
          acao: string
          aluno_id: string
          created_at: string
          device_user_id: number
          id: string
          iniciado_em: string | null
          payload: NonNullable<Json>
          processado_em: string | null
          proxima_tentativa_em: string
          status: string
          tentativas: number
          ultimo_erro: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          aluno_id: string
          created_at?: string
          device_user_id: number
          id?: string
          iniciado_em?: string | null
          payload?: NonNullable<Json>
          processado_em?: string | null
          proxima_tentativa_em?: string
          status?: string
          tentativas?: number
          ultimo_erro?: string | null
        }
        Update: {
          acao?: string
          aluno_id?: string
          created_at?: string
          device_user_id?: number
          id?: string
          iniciado_em?: string | null
          payload?: NonNullable<Json>
          processado_em?: string | null
          proxima_tentativa_em?: string
          status?: string
          tentativas?: number
          ultimo_erro?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "facial_fila_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facial_fila_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      facial_links_responsavel: {
        Row: {
          aluno_id: string
          consentimento_id: string | null
          criado_em: string | null
          criado_por: string
          expira_em: string
          id: string
          revogado_em: string | null
          token_hash: string
          usado_em: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          consentimento_id?: string | null
          criado_em?: string | null
          criado_por: string
          expira_em?: string
          id?: string
          revogado_em?: string | null
          token_hash: string
          usado_em?: string | null
        }
        Update: {
          aluno_id?: string
          consentimento_id?: string | null
          criado_em?: string | null
          criado_por?: string
          expira_em?: string
          id?: string
          revogado_em?: string | null
          token_hash?: string
          usado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "facial_links_responsavel_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facial_links_responsavel_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "facial_links_responsavel_consentimento_id_fkey"
            columns: ["consentimento_id"]
            isOneToOne: false
            referencedRelation: "facial_consentimentos"
            referencedColumns: ["id"]
          },
        ]
      }
      festa_acompanhantes: {
        Row: {
          confirmacao_id: string
          consumo: string[]
          criado_em: string
          id: string
          intolerancias: string[]
          nome: string
        }
        ComputedFields: never
        Insert: {
          confirmacao_id: string
          consumo?: string[]
          criado_em?: string
          id?: string
          intolerancias?: string[]
          nome: string
        }
        Update: {
          confirmacao_id?: string
          consumo?: string[]
          criado_em?: string
          id?: string
          intolerancias?: string[]
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "festa_acompanhantes_confirmacao_id_fkey"
            columns: ["confirmacao_id"]
            isOneToOne: false
            referencedRelation: "festa_confirmacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      festa_audios: {
        Row: {
          ano: string
          atualizado_em: string
          caminho: string | null
          duracao_segundos: number | null
          url_audio: string
        }
        ComputedFields: never
        Insert: {
          ano: string
          atualizado_em?: string
          caminho?: string | null
          duracao_segundos?: number | null
          url_audio: string
        }
        Update: {
          ano?: string
          atualizado_em?: string
          caminho?: string | null
          duracao_segundos?: number | null
          url_audio?: string
        }
        Relationships: []
      }
      festa_confirmacoes: {
        Row: {
          acesso_hash: string | null
          acompanhantes: NonNullable<Json>
          atualizado_em: string
          atualizado_por: string | null
          consumo: string[]
          criado_em: string
          criado_por: string | null
          email: string | null
          id: string
          intolerancias: string[]
          nome: string
          observacao: string | null
          origem: string
          pagamento_forma: string | null
          pago_em: string | null
          pago_valor_centavos: number | null
          pix_copia_e_cola: string | null
          pix_expira_em: string | null
          status: string
          total_centavos: number
          total_pessoas: number
          txid: string | null
          vinculo: string
          voucher_id: string | null
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          acesso_hash?: string | null
          acompanhantes?: NonNullable<Json>
          atualizado_em?: string
          atualizado_por?: string | null
          consumo?: string[]
          criado_em?: string
          criado_por?: string | null
          email?: string | null
          id?: string
          intolerancias?: string[]
          nome: string
          observacao?: string | null
          origem?: string
          pagamento_forma?: string | null
          pago_em?: string | null
          pago_valor_centavos?: number | null
          pix_copia_e_cola?: string | null
          pix_expira_em?: string | null
          status?: string
          total_centavos?: number
          total_pessoas: number
          txid?: string | null
          vinculo: string
          voucher_id?: string | null
          whatsapp: string
        }
        Update: {
          acesso_hash?: string | null
          acompanhantes?: NonNullable<Json>
          atualizado_em?: string
          atualizado_por?: string | null
          consumo?: string[]
          criado_em?: string
          criado_por?: string | null
          email?: string | null
          id?: string
          intolerancias?: string[]
          nome?: string
          observacao?: string | null
          origem?: string
          pagamento_forma?: string | null
          pago_em?: string | null
          pago_valor_centavos?: number | null
          pix_copia_e_cola?: string | null
          pix_expira_em?: string | null
          status?: string
          total_centavos?: number
          total_pessoas?: number
          txid?: string | null
          vinculo?: string
          voucher_id?: string | null
          whatsapp?: string
        }
        Relationships: []
      }
      festa_eventos: {
        Row: {
          acao: string
          confirmacao_id: string | null
          criado_em: string
          detalhes: Json | null
          id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          confirmacao_id?: string | null
          criado_em?: string
          detalhes?: Json | null
          id?: string
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          confirmacao_id?: string | null
          criado_em?: string
          detalhes?: Json | null
          id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "festa_eventos_confirmacao_id_fkey"
            columns: ["confirmacao_id"]
            isOneToOne: false
            referencedRelation: "festa_confirmacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      festa_fotos: {
        Row: {
          alt: string | null
          ano: string
          caminho: string | null
          created_at: string
          criado_por: string | null
          id: string
          ordem: number
          url: string
        }
        ComputedFields: never
        Insert: {
          alt?: string | null
          ano: string
          caminho?: string | null
          created_at?: string
          criado_por?: string | null
          id?: string
          ordem?: number
          url: string
        }
        Update: {
          alt?: string | null
          ano?: string
          caminho?: string | null
          created_at?: string
          criado_por?: string | null
          id?: string
          ordem?: number
          url?: string
        }
        Relationships: []
      }
      festa_fotos_comentarios: {
        Row: {
          created_at: string
          foto_id: string
          id: string
          ip_hash: string | null
          nome: string
          texto: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          foto_id: string
          id?: string
          ip_hash?: string | null
          nome: string
          texto: string
        }
        Update: {
          created_at?: string
          foto_id?: string
          id?: string
          ip_hash?: string | null
          nome?: string
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "festa_fotos_comentarios_foto_id_fkey"
            columns: ["foto_id"]
            isOneToOne: false
            referencedRelation: "festa_fotos"
            referencedColumns: ["id"]
          },
        ]
      }
      festa_fotos_curtidas: {
        Row: {
          created_at: string
          foto_id: string
          visitante_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          foto_id: string
          visitante_id: string
        }
        Update: {
          created_at?: string
          foto_id?: string
          visitante_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "festa_fotos_curtidas_foto_id_fkey"
            columns: ["foto_id"]
            isOneToOne: false
            referencedRelation: "festa_fotos"
            referencedColumns: ["id"]
          },
        ]
      }
      festa_rate_limit: {
        Row: {
          chave: string
          criado_em: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          criado_em?: string
        }
        Update: {
          chave?: string
          criado_em?: string
        }
        Relationships: []
      }
      festa_vouchers: {
        Row: {
          ativo: boolean
          codigo_exibicao: string | null
          codigo_hash: string
          criado_em: string
          desconto_centavos_pessoa: number | null
          desconto_pct: number
          descricao: string | null
          id: string
          usos: number
          usos_max: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo_exibicao?: string | null
          codigo_hash: string
          criado_em?: string
          desconto_centavos_pessoa?: number | null
          desconto_pct?: number
          descricao?: string | null
          id?: string
          usos?: number
          usos_max?: number | null
        }
        Update: {
          ativo?: boolean
          codigo_exibicao?: string | null
          codigo_hash?: string
          criado_em?: string
          desconto_centavos_pessoa?: number | null
          desconto_pct?: number
          descricao?: string | null
          id?: string
          usos?: number
          usos_max?: number | null
        }
        Relationships: []
      }
      forca_amostras_fortem: {
        Row: {
          created_at: string
          data_execucao: string | null
          fonte: string
          id: string
          idade: number
          movimento: string
          sexo: string
          valor_kgf: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_execucao?: string | null
          fonte?: string
          id?: string
          idade: number
          movimento: string
          sexo: string
          valor_kgf: number
        }
        Update: {
          created_at?: string
          data_execucao?: string | null
          fonte?: string
          id?: string
          idade?: number
          movimento?: string
          sexo?: string
          valor_kgf?: number
        }
        Relationships: []
      }
      forca_valores_referencia: {
        Row: {
          created_at: string
          faixa_label: string
          faixa_max: number
          faixa_min: number
          fonte: string
          id: string
          movimento: string
          sexo: string
          valor_kgf: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          faixa_label: string
          faixa_max: number
          faixa_min: number
          fonte?: string
          id?: string
          movimento: string
          sexo: string
          valor_kgf: number
        }
        Update: {
          created_at?: string
          faixa_label?: string
          faixa_max?: number
          faixa_min?: number
          fonte?: string
          id?: string
          movimento?: string
          sexo?: string
          valor_kgf?: number
        }
        Relationships: []
      }
      formas_pagamento: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          ordem: number
          permite_parcelamento: boolean
          slug: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          ordem?: number
          permite_parcelamento?: boolean
          slug: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          ordem?: number
          permite_parcelamento?: boolean
          slug?: string
        }
        Relationships: []
      }
      fornecedores: {
        Row: {
          ativo: boolean
          cargo_confianca: boolean
          categoria_padrao_id: string | null
          chave_pix: string | null
          cpf_cnpj: string | null
          created_at: string
          eh_funcionario: boolean
          email: string | null
          id: string
          nome: string
          observacao: string | null
          profissional_user_id: string | null
          telefone: string | null
          tipo_pessoa: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cargo_confianca?: boolean
          categoria_padrao_id?: string | null
          chave_pix?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          eh_funcionario?: boolean
          email?: string | null
          id?: string
          nome: string
          observacao?: string | null
          profissional_user_id?: string | null
          telefone?: string | null
          tipo_pessoa?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cargo_confianca?: boolean
          categoria_padrao_id?: string | null
          chave_pix?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          eh_funcionario?: boolean
          email?: string | null
          id?: string
          nome?: string
          observacao?: string | null
          profissional_user_id?: string | null
          telefone?: string | null
          tipo_pessoa?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fornecedores_categoria_padrao_id_fkey"
            columns: ["categoria_padrao_id"]
            isOneToOne: false
            referencedRelation: "despesas_categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      fotos_buscas_log: {
        Row: {
          criado_em: string
          evento_id: string
          id: string
          lead_id: string | null
          qtd_encontradas: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          evento_id: string
          id?: string
          lead_id?: string | null
          qtd_encontradas?: number
        }
        Update: {
          criado_em?: string
          evento_id?: string
          id?: string
          lead_id?: string | null
          qtd_encontradas?: number
        }
        Relationships: [
          {
            foreignKeyName: "fotos_buscas_log_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos_fotos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fotos_buscas_log_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads_fotos"
            referencedColumns: ["id"]
          },
        ]
      }
      fotos_evento: {
        Row: {
          alerta_moderacao: boolean
          altura: number | null
          criado_em: string
          enviado_por: string | null
          envio_id: string | null
          erro_indexacao: string | null
          evento_id: string
          id: string
          largura: number | null
          moderado_em: string | null
          moderado_por: string | null
          orientacao: string | null
          origem: string
          qtd_rostos: number
          rotulos_moderacao: NonNullable<Json>
          status_indexacao: string
          status_moderacao: string
          storage_path: string
          storage_path_miniatura: string | null
          storage_path_preview: string | null
          upload_concluido: boolean
        }
        ComputedFields: never
        Insert: {
          alerta_moderacao?: boolean
          altura?: number | null
          criado_em?: string
          enviado_por?: string | null
          envio_id?: string | null
          erro_indexacao?: string | null
          evento_id: string
          id?: string
          largura?: number | null
          moderado_em?: string | null
          moderado_por?: string | null
          orientacao?: string | null
          origem: string
          qtd_rostos?: number
          rotulos_moderacao?: NonNullable<Json>
          status_indexacao?: string
          status_moderacao?: string
          storage_path: string
          storage_path_miniatura?: string | null
          storage_path_preview?: string | null
          upload_concluido?: boolean
        }
        Update: {
          alerta_moderacao?: boolean
          altura?: number | null
          criado_em?: string
          enviado_por?: string | null
          envio_id?: string | null
          erro_indexacao?: string | null
          evento_id?: string
          id?: string
          largura?: number | null
          moderado_em?: string | null
          moderado_por?: string | null
          orientacao?: string | null
          origem?: string
          qtd_rostos?: number
          rotulos_moderacao?: NonNullable<Json>
          status_indexacao?: string
          status_moderacao?: string
          storage_path?: string
          storage_path_miniatura?: string | null
          storage_path_preview?: string | null
          upload_concluido?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "fotos_evento_enviado_por_fkey"
            columns: ["enviado_por"]
            isOneToOne: false
            referencedRelation: "leads_fotos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fotos_evento_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos_fotos"
            referencedColumns: ["id"]
          },
        ]
      }
      historico_pagamentos_clientes: {
        Row: {
          aluno_id: string | null
          ano: number
          cliente_codigo_legado: string | null
          cliente_cpf_ultimos3: string | null
          cliente_nome_legado: string | null
          confiabilidade: string
          created_at: string
          fonte: string
          formas_pagamento: string | null
          id: string
          observacao: string | null
          primeira_data: string | null
          qtd_transacoes: number
          ultima_data: string | null
          updated_at: string
          valor_liquido_total: number | null
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          ano: number
          cliente_codigo_legado?: string | null
          cliente_cpf_ultimos3?: string | null
          cliente_nome_legado?: string | null
          confiabilidade: string
          created_at?: string
          fonte: string
          formas_pagamento?: string | null
          id?: string
          observacao?: string | null
          primeira_data?: string | null
          qtd_transacoes?: number
          ultima_data?: string | null
          updated_at?: string
          valor_liquido_total?: number | null
          valor_total: number
        }
        Update: {
          aluno_id?: string | null
          ano?: number
          cliente_codigo_legado?: string | null
          cliente_cpf_ultimos3?: string | null
          cliente_nome_legado?: string | null
          confiabilidade?: string
          created_at?: string
          fonte?: string
          formas_pagamento?: string | null
          id?: string
          observacao?: string | null
          primeira_data?: string | null
          qtd_transacoes?: number
          ultima_data?: string | null
          updated_at?: string
          valor_liquido_total?: number | null
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "historico_pagamentos_clientes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historico_pagamentos_clientes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      historico_profissional: {
        Row: {
          aluno_id: string
          autor_id: string
          categoria: string
          created_at: string
          descricao: string
          id: string
          notificacao_id: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          autor_id: string
          categoria: string
          created_at?: string
          descricao: string
          id?: string
          notificacao_id?: string | null
        }
        Update: {
          aluno_id?: string
          autor_id?: string
          categoria?: string
          created_at?: string
          descricao?: string
          id?: string
          notificacao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "historico_profissional_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historico_profissional_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      import_aceite_historico_log: {
        Row: {
          aluno_id: string | null
          contrato_id: string | null
          created_at: string
          documento_id: string | null
          id: string
          motivo: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          contrato_id?: string | null
          created_at?: string
          documento_id?: string | null
          id?: string
          motivo?: string | null
          status: string
        }
        Update: {
          aluno_id?: string | null
          contrato_id?: string | null
          created_at?: string
          documento_id?: string | null
          id?: string
          motivo?: string | null
          status?: string
        }
        Relationships: []
      }
      inadimplencias: {
        Row: {
          aluno_id: string
          cobranca_id: string
          contrato_id: string
          created_at: string
          data_regularizacao: string | null
          data_vencimento: string
          id: string
          notificacoes: NonNullable<Json>
          status: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          cobranca_id: string
          contrato_id: string
          created_at?: string
          data_regularizacao?: string | null
          data_vencimento: string
          id?: string
          notificacoes?: NonNullable<Json>
          status?: string
          valor: number
        }
        Update: {
          aluno_id?: string
          cobranca_id?: string
          contrato_id?: string
          created_at?: string
          data_regularizacao?: string | null
          data_vencimento?: string
          id?: string
          notificacoes?: NonNullable<Json>
          status?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "inadimplencias_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inadimplencias_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "inadimplencias_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "cobrancas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inadimplencias_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_cartao_parcelado"
            referencedColumns: ["cobranca_id"]
          },
          {
            foreignKeyName: "inadimplencias_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_mensalidades"
            referencedColumns: ["cobranca_id"]
          },
          {
            foreignKeyName: "inadimplencias_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inadimplencias_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "vw_contratos_vencendo"
            referencedColumns: ["contrato_id"]
          },
        ]
      }
      integracao_certificados: {
        Row: {
          ativo: boolean
          atualizado_por: string | null
          chave: string
          created_at: string
          data_validade: string | null
          descricao: string | null
          dias_alerta: number
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_por?: string | null
          chave: string
          created_at?: string
          data_validade?: string | null
          descricao?: string | null
          dias_alerta?: number
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          atualizado_por?: string | null
          chave?: string
          created_at?: string
          data_validade?: string | null
          descricao?: string | null
          dias_alerta?: number
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      inter_cob_tokens: {
        Row: {
          access_token: string
          created_at: string
          expires_at: string
          id: string
          scope: string | null
        }
        ComputedFields: never
        Insert: {
          access_token: string
          created_at?: string
          expires_at: string
          id?: string
          scope?: string | null
        }
        Update: {
          access_token?: string
          created_at?: string
          expires_at?: string
          id?: string
          scope?: string | null
        }
        Relationships: []
      }
      inter_extrato_movimentos: {
        Row: {
          chave_natural: string
          criado_em: string
          data_entrada: string
          descricao: string | null
          id: string
          numero_documento: string | null
          raw: NonNullable<Json>
          tipo_operacao: string
          tipo_transacao: string | null
          titulo: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          chave_natural: string
          criado_em?: string
          data_entrada: string
          descricao?: string | null
          id?: string
          numero_documento?: string | null
          raw: NonNullable<Json>
          tipo_operacao: string
          tipo_transacao?: string | null
          titulo?: string | null
          valor: number
        }
        Update: {
          chave_natural?: string
          criado_em?: string
          data_entrada?: string
          descricao?: string | null
          id?: string
          numero_documento?: string | null
          raw?: NonNullable<Json>
          tipo_operacao?: string
          tipo_transacao?: string | null
          titulo?: string | null
          valor?: number
        }
        Relationships: []
      }
      inter_tokens: {
        Row: {
          access_token: string
          created_at: string
          credencial: string | null
          expires_at: string
          id: string
          scope: string | null
        }
        ComputedFields: never
        Insert: {
          access_token: string
          created_at?: string
          credencial?: string | null
          expires_at: string
          id?: string
          scope?: string | null
        }
        Update: {
          access_token?: string
          created_at?: string
          credencial?: string | null
          expires_at?: string
          id?: string
          scope?: string | null
        }
        Relationships: []
      }
      ipca_indices: {
        Row: {
          atualizado_em: string
          fonte: string
          mes: string
          variacao: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          fonte: string
          mes: string
          variacao: number
        }
        Update: {
          atualizado_em?: string
          fonte?: string
          mes?: string
          variacao?: number
        }
        Relationships: []
      }
      knowledge_articles: {
        Row: {
          aliases: string[] | null
          ativo: boolean
          category_id: string
          created_at: string
          created_by: string | null
          id: string
          palavras_chave: string[] | null
          pergunta: string
          resposta: string
          updated_at: string
          updated_by: string | null
          util_nao: number
          util_sim: number
          visualizacoes: number
        }
        ComputedFields: never
        Insert: {
          aliases?: string[] | null
          ativo?: boolean
          category_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          palavras_chave?: string[] | null
          pergunta: string
          resposta: string
          updated_at?: string
          updated_by?: string | null
          util_nao?: number
          util_sim?: number
          visualizacoes?: number
        }
        Update: {
          aliases?: string[] | null
          ativo?: boolean
          category_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          palavras_chave?: string[] | null
          pergunta?: string
          resposta?: string
          updated_at?: string
          updated_by?: string | null
          util_nao?: number
          util_sim?: number
          visualizacoes?: number
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_articles_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "knowledge_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_categories: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          icone: string | null
          id: string
          nome: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          icone?: string | null
          id?: string
          nome: string
          ordem?: number
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          icone?: string | null
          id?: string
          nome?: string
          ordem?: number
        }
        Relationships: []
      }
      lead_origens: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          id: string
          nome: string
          ordem: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          nome: string
          ordem?: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          nome?: string
          ordem?: number
          updated_at?: string
        }
        Relationships: []
      }
      leads_fotos: {
        Row: {
          aceite_biometria: boolean
          aceite_biometria_em: string | null
          aceite_publicacao: boolean
          aceite_publicacao_em: string | null
          criado_em: string
          email: string | null
          evento_id: string
          id: string
          nome: string
          qtd_buscas: number
          qtd_fotos_encontradas: number
          qtd_fotos_enviadas: number
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          aceite_biometria?: boolean
          aceite_biometria_em?: string | null
          aceite_publicacao?: boolean
          aceite_publicacao_em?: string | null
          criado_em?: string
          email?: string | null
          evento_id: string
          id?: string
          nome: string
          qtd_buscas?: number
          qtd_fotos_encontradas?: number
          qtd_fotos_enviadas?: number
          whatsapp: string
        }
        Update: {
          aceite_biometria?: boolean
          aceite_biometria_em?: string | null
          aceite_publicacao?: boolean
          aceite_publicacao_em?: string | null
          criado_em?: string
          email?: string | null
          evento_id?: string
          id?: string
          nome?: string
          qtd_buscas?: number
          qtd_fotos_encontradas?: number
          qtd_fotos_enviadas?: number
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_fotos_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos_fotos"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_annexes: {
        Row: {
          aluno_id: string | null
          attachment_url: string | null
          cpf: string | null
          cpf_encrypted: string | null
          cpf_hash: string | null
          cpf_ultimos3: string | null
          created_at: string
          data_nascimento: string | null
          document_type: string
          email: string
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          id: string
          image_usage: boolean
          ip_address: string | null
          medical_status: string
          nome: string
          signature_data: string | null
          signed_at: string
          telefone: string | null
          updated_at: string
          valid_until: string
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          attachment_url?: string | null
          cpf?: string | null
          cpf_encrypted?: string | null
          cpf_hash?: string | null
          cpf_ultimos3?: string | null
          created_at?: string
          data_nascimento?: string | null
          document_type?: string
          email: string
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          id?: string
          image_usage?: boolean
          ip_address?: string | null
          medical_status: string
          nome: string
          signature_data?: string | null
          signed_at?: string
          telefone?: string | null
          updated_at?: string
          valid_until?: string
        }
        Update: {
          aluno_id?: string | null
          attachment_url?: string | null
          cpf?: string | null
          cpf_encrypted?: string | null
          cpf_hash?: string | null
          cpf_ultimos3?: string | null
          created_at?: string
          data_nascimento?: string | null
          document_type?: string
          email?: string
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          id?: string
          image_usage?: boolean
          ip_address?: string | null
          medical_status?: string
          nome?: string
          signature_data?: string | null
          signed_at?: string
          telefone?: string | null
          updated_at?: string
          valid_until?: string
        }
        Relationships: [
          {
            foreignKeyName: "legal_annexes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "legal_annexes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      links_cartao: {
        Row: {
          aluno_id: string
          created_at: string
          criado_por: string | null
          expira_em: string
          id: string
          origem: string
          token: string
          usado: boolean
          usado_em: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          criado_por?: string | null
          expira_em?: string
          id?: string
          origem?: string
          token?: string
          usado?: boolean
          usado_em?: string | null
        }
        Update: {
          aluno_id?: string
          created_at?: string
          criado_por?: string | null
          expira_em?: string
          id?: string
          origem?: string
          token?: string
          usado?: boolean
          usado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "links_cartao_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "links_cartao_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "links_cartao_created_by_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      links_contrato: {
        Row: {
          aluno_id: string
          contrato_documento_id: string
          created_at: string
          criado_por: string | null
          expira_em: string
          id: string
          origem: string | null
          token: string
          usado: boolean
          usado_em: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          contrato_documento_id: string
          created_at?: string
          criado_por?: string | null
          expira_em: string
          id?: string
          origem?: string | null
          token: string
          usado?: boolean
          usado_em?: string | null
        }
        Update: {
          aluno_id?: string
          contrato_documento_id?: string
          created_at?: string
          criado_por?: string | null
          expira_em?: string
          id?: string
          origem?: string | null
          token?: string
          usado?: boolean
          usado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "links_contrato_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "links_contrato_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "links_contrato_contrato_documento_id_fkey"
            columns: ["contrato_documento_id"]
            isOneToOne: false
            referencedRelation: "contratos_documentos"
            referencedColumns: ["id"]
          },
        ]
      }
      links_pagamento: {
        Row: {
          criado_em: string
          criado_por: string | null
          expira_em: string
          humano_em: string | null
          id: string
          parcelas_fixas: boolean | null
          parcelas_max: number | null
          token: string
          usado_em: string | null
          venda_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          expira_em?: string
          humano_em?: string | null
          id?: string
          parcelas_fixas?: boolean | null
          parcelas_max?: number | null
          token: string
          usado_em?: string | null
          venda_id: string
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          expira_em?: string
          humano_em?: string | null
          id?: string
          parcelas_fixas?: boolean | null
          parcelas_max?: number | null
          token?: string
          usado_em?: string | null
          venda_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "corrida_links_pagamento_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_cancelamentos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "corrida_links_pagamento_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_vendas_resumo"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "corrida_links_pagamento_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corrida_links_pagamento_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_servicos"
            referencedColumns: ["venda_id"]
          },
        ]
      }
      loja_promocao_brinde: {
        Row: {
          ativo: boolean
          brinde_1_imagem_url: string | null
          brinde_1_nome: string
          brinde_2_imagem_url: string | null
          brinde_2_nome: string
          data_fim: string
          id: string
          updated_at: string
          valor_minimo: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          brinde_1_imagem_url?: string | null
          brinde_1_nome?: string
          brinde_2_imagem_url?: string | null
          brinde_2_nome?: string
          data_fim?: string
          id?: string
          updated_at?: string
          valor_minimo?: number
        }
        Update: {
          ativo?: boolean
          brinde_1_imagem_url?: string | null
          brinde_1_nome?: string
          brinde_2_imagem_url?: string | null
          brinde_2_nome?: string
          data_fim?: string
          id?: string
          updated_at?: string
          valor_minimo?: number
        }
        Relationships: []
      }
      mapeamento_beneficiarios_pix: {
        Row: {
          ativo: boolean
          created_at: string
          despesa_descricao: string
          id: string
          padrao_pix: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          despesa_descricao: string
          id?: string
          padrao_pix: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          despesa_descricao?: string
          id?: string
          padrao_pix?: string
        }
        Relationships: []
      }
      meios_pagamento_config: {
        Row: {
          ativo: boolean
          created_at: string
          meio: string
          prazo_recebimento_dias: number
          prazo_unidade: string
          taxa_percentual: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          meio: string
          prazo_recebimento_dias?: number
          prazo_unidade?: string
          taxa_percentual?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          created_at?: string
          meio?: string
          prazo_recebimento_dias?: number
          prazo_unidade?: string
          taxa_percentual?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      mobilidade_amostras_fortem: {
        Row: {
          created_at: string
          faixa_etaria: string | null
          fonte: string
          id: string
          metrica: string
          sexo: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          faixa_etaria?: string | null
          fonte?: string
          id?: string
          metrica: string
          sexo: string
          valor: number
        }
        Update: {
          created_at?: string
          faixa_etaria?: string | null
          fonte?: string
          id?: string
          metrica?: string
          sexo?: string
          valor?: number
        }
        Relationships: []
      }
      mobilidade_assimetria_fortem: {
        Row: {
          assimetria_pct: number
          created_at: string
          faixa_etaria: string | null
          fonte: string
          id: string
          metrica: string
          sexo: string
        }
        ComputedFields: never
        Insert: {
          assimetria_pct: number
          created_at?: string
          faixa_etaria?: string | null
          fonte?: string
          id?: string
          metrica: string
          sexo: string
        }
        Update: {
          assimetria_pct?: number
          created_at?: string
          faixa_etaria?: string | null
          fonte?: string
          id?: string
          metrica?: string
          sexo?: string
        }
        Relationships: []
      }
      msg_campanha_destinatarios: {
        Row: {
          aluno_id: string
          campanha_id: string
          canal: string
          criado_em: string
          enviado_em: string | null
          erro: string | null
          id: string
          nome: string | null
          reservado_em: string | null
          status: string
          telefone_norm: string | null
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          campanha_id: string
          canal: string
          criado_em?: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          nome?: string | null
          reservado_em?: string | null
          status?: string
          telefone_norm?: string | null
          wa_message_id?: string | null
        }
        Update: {
          aluno_id?: string
          campanha_id?: string
          canal?: string
          criado_em?: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          nome?: string | null
          reservado_em?: string | null
          status?: string
          telefone_norm?: string | null
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "msg_campanha_destinatarios_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "msg_campanhas"
            referencedColumns: ["id"]
          },
        ]
      }
      msg_campanhas: {
        Row: {
          agendado_para: string | null
          atualizado_em: string
          canal: string
          confirmado_em: string | null
          confirmado_por: string | null
          confirmado_total: number | null
          criado_em: string
          criado_por: string | null
          deduplicados: number | null
          filtro: NonNullable<Json>
          id: string
          lote_limite: number
          modelo_id: string | null
          nome: string
          preparado_em: string | null
          selecao: NonNullable<Json>
          status: string
          total_preparado: number | null
        }
        ComputedFields: never
        Insert: {
          agendado_para?: string | null
          atualizado_em?: string
          canal?: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          confirmado_total?: number | null
          criado_em?: string
          criado_por?: string | null
          deduplicados?: number | null
          filtro?: NonNullable<Json>
          id?: string
          lote_limite?: number
          modelo_id?: string | null
          nome: string
          preparado_em?: string | null
          selecao?: NonNullable<Json>
          status?: string
          total_preparado?: number | null
        }
        Update: {
          agendado_para?: string | null
          atualizado_em?: string
          canal?: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          confirmado_total?: number | null
          criado_em?: string
          criado_por?: string | null
          deduplicados?: number | null
          filtro?: NonNullable<Json>
          id?: string
          lote_limite?: number
          modelo_id?: string | null
          nome?: string
          preparado_em?: string | null
          selecao?: NonNullable<Json>
          status?: string
          total_preparado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "msg_campanhas_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "msg_modelos"
            referencedColumns: ["id"]
          },
        ]
      }
      msg_config: {
        Row: {
          atualizado_em: string
          chave: string
          valor: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          chave: string
          valor: NonNullable<Json>
        }
        Update: {
          atualizado_em?: string
          chave?: string
          valor?: NonNullable<Json>
        }
        Relationships: []
      }
      msg_modelos: {
        Row: {
          assunto: string | null
          ativo: boolean
          botao_texto: string | null
          botao_tipo: string
          botao_url: string | null
          canal: string
          categoria: string | null
          corpo_html: string | null
          created_at: string
          criado_por: string | null
          id: string
          idioma: string
          meta_nome: string | null
          nome: string
          status: string
          texto: string | null
          updated_at: string
          variaveis: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          assunto?: string | null
          ativo?: boolean
          botao_texto?: string | null
          botao_tipo?: string
          botao_url?: string | null
          canal: string
          categoria?: string | null
          corpo_html?: string | null
          created_at?: string
          criado_por?: string | null
          id?: string
          idioma?: string
          meta_nome?: string | null
          nome: string
          status?: string
          texto?: string | null
          updated_at?: string
          variaveis?: NonNullable<Json>
        }
        Update: {
          assunto?: string | null
          ativo?: boolean
          botao_texto?: string | null
          botao_tipo?: string
          botao_url?: string | null
          canal?: string
          categoria?: string | null
          corpo_html?: string | null
          created_at?: string
          criado_por?: string | null
          id?: string
          idioma?: string
          meta_nome?: string | null
          nome?: string
          status?: string
          texto?: string | null
          updated_at?: string
          variaveis?: NonNullable<Json>
        }
        Relationships: []
      }
      msg_optout: {
        Row: {
          aluno_id: string | null
          canal: string
          criado_em: string
          criado_por: string | null
          email_norm: string | null
          id: string
          motivo: string | null
          origem: string
          telefone_norm: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          canal: string
          criado_em?: string
          criado_por?: string | null
          email_norm?: string | null
          id?: string
          motivo?: string | null
          origem?: string
          telefone_norm?: string | null
        }
        Update: {
          aluno_id?: string | null
          canal?: string
          criado_em?: string
          criado_por?: string | null
          email_norm?: string | null
          id?: string
          motivo?: string | null
          origem?: string
          telefone_norm?: string | null
        }
        Relationships: []
      }
      msg_testes: {
        Row: {
          criado_em: string
          criado_por: string | null
          erro: string | null
          id: string
          modelo_id: string | null
          nome_teste: string | null
          status: string
          telefone_norm: string | null
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          erro?: string | null
          id?: string
          modelo_id?: string | null
          nome_teste?: string | null
          status: string
          telefone_norm?: string | null
          wa_message_id?: string | null
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          erro?: string | null
          id?: string
          modelo_id?: string | null
          nome_teste?: string | null
          status?: string
          telefone_norm?: string | null
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "msg_testes_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "msg_modelos"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacao_categorias_custom: {
        Row: {
          ativo: boolean
          cor: string
          created_at: string
          criado_por: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cor?: string
          created_at?: string
          criado_por: string
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          cor?: string
          created_at?: string
          criado_por?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      notificacao_comentarios: {
        Row: {
          anexo_nome: string | null
          anexo_tipo: string | null
          anexo_url: string | null
          comentario: string
          created_at: string
          id: string
          notificacao_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          anexo_nome?: string | null
          anexo_tipo?: string | null
          anexo_url?: string | null
          comentario: string
          created_at?: string
          id?: string
          notificacao_id: string
          usuario_id: string
        }
        Update: {
          anexo_nome?: string | null
          anexo_tipo?: string | null
          anexo_url?: string | null
          comentario?: string
          created_at?: string
          id?: string
          notificacao_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacao_comentarios_notificacao_id_fkey"
            columns: ["notificacao_id"]
            isOneToOne: false
            referencedRelation: "notificacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacao_conversao_log: {
        Row: {
          aluno_id: string
          created_at: string
          notificacao_id: string | null
          plano_id: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          notificacao_id?: string | null
          plano_id?: string | null
        }
        Update: {
          aluno_id?: string
          created_at?: string
          notificacao_id?: string | null
          plano_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notificacao_conversao_log_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificacao_conversao_log_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "notificacao_conversao_log_notificacao_id_fkey"
            columns: ["notificacao_id"]
            isOneToOne: false
            referencedRelation: "notificacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificacao_conversao_log_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificacao_conversao_log_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "v_planos_base"
            referencedColumns: ["plano_id"]
          },
        ]
      }
      notificacao_destinatarios: {
        Row: {
          assinatura_digital: string | null
          created_at: string
          fixada_em: string | null
          id: string
          notificacao_id: string
          status: Database["public"]["Enums"]["notif_dest_status"]
          ultima_leitura_em: string | null
          usuario_id: string
          visualizado_em: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura_digital?: string | null
          created_at?: string
          fixada_em?: string | null
          id?: string
          notificacao_id: string
          status?: Database["public"]["Enums"]["notif_dest_status"]
          ultima_leitura_em?: string | null
          usuario_id: string
          visualizado_em?: string | null
        }
        Update: {
          assinatura_digital?: string | null
          created_at?: string
          fixada_em?: string | null
          id?: string
          notificacao_id?: string
          status?: Database["public"]["Enums"]["notif_dest_status"]
          ultima_leitura_em?: string | null
          usuario_id?: string
          visualizado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notificacao_destinatarios_notificacao_id_fkey"
            columns: ["notificacao_id"]
            isOneToOne: false
            referencedRelation: "notificacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacao_email_config: {
        Row: {
          agenda_diaria_horario: string
          atividades_monitoradas: string[]
          destinatarios_regra: string
          emails_extras: string[]
          enviar_agenda_diaria: boolean
          enviar_em_agendamento: boolean
          enviar_em_cancelamento: boolean
          enviar_notificacao_nova: boolean
          enviar_notificacao_resposta: boolean
          enviar_tarefa_automatica: boolean
          enviar_tarefa_criada: boolean
          exigir_aluno_vinculado: boolean
          id: number
          remetente_email: string
          remetente_nome: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          agenda_diaria_horario?: string
          atividades_monitoradas?: string[]
          destinatarios_regra?: string
          emails_extras?: string[]
          enviar_agenda_diaria?: boolean
          enviar_em_agendamento?: boolean
          enviar_em_cancelamento?: boolean
          enviar_notificacao_nova?: boolean
          enviar_notificacao_resposta?: boolean
          enviar_tarefa_automatica?: boolean
          enviar_tarefa_criada?: boolean
          exigir_aluno_vinculado?: boolean
          id?: number
          remetente_email?: string
          remetente_nome?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          agenda_diaria_horario?: string
          atividades_monitoradas?: string[]
          destinatarios_regra?: string
          emails_extras?: string[]
          enviar_agenda_diaria?: boolean
          enviar_em_agendamento?: boolean
          enviar_em_cancelamento?: boolean
          enviar_notificacao_nova?: boolean
          enviar_notificacao_resposta?: boolean
          enviar_tarefa_automatica?: boolean
          enviar_tarefa_criada?: boolean
          exigir_aluno_vinculado?: boolean
          id?: number
          remetente_email?: string
          remetente_nome?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      notificacao_email_log: {
        Row: {
          enviado_em: string
          evento: string
          id: string
          notificacao_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          enviado_em?: string
          evento: string
          id?: string
          notificacao_id: string
          usuario_id?: string | null
        }
        Update: {
          enviado_em?: string
          evento?: string
          id?: string
          notificacao_id?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      notificacao_historico: {
        Row: {
          acao: Database["public"]["Enums"]["notif_acao"]
          created_at: string
          id: string
          notificacao_id: string
          payload: NonNullable<Json>
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: Database["public"]["Enums"]["notif_acao"]
          created_at?: string
          id?: string
          notificacao_id: string
          payload?: NonNullable<Json>
          usuario_id?: string | null
        }
        Update: {
          acao?: Database["public"]["Enums"]["notif_acao"]
          created_at?: string
          id?: string
          notificacao_id?: string
          payload?: NonNullable<Json>
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notificacao_historico_notificacao_id_fkey"
            columns: ["notificacao_id"]
            isOneToOne: false
            referencedRelation: "notificacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes: {
        Row: {
          agenda_id: string | null
          aluno_id: string | null
          categoria: Database["public"]["Enums"]["notif_categoria"]
          categoria_custom_id: string | null
          created_at: string
          criado_por: string
          descricao: string
          enviar_email: boolean
          enviar_whatsapp: boolean
          id: string
          prazo: string | null
          prioridade: Database["public"]["Enums"]["notif_prioridade"]
          requer_confirmacao_leitura: boolean
          reuniao_data: string | null
          reuniao_local: string | null
          status: Database["public"]["Enums"]["notif_status"]
          tipo: Database["public"]["Enums"]["notif_tipo"]
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agenda_id?: string | null
          aluno_id?: string | null
          categoria?: Database["public"]["Enums"]["notif_categoria"]
          categoria_custom_id?: string | null
          created_at?: string
          criado_por: string
          descricao: string
          enviar_email?: boolean
          enviar_whatsapp?: boolean
          id?: string
          prazo?: string | null
          prioridade?: Database["public"]["Enums"]["notif_prioridade"]
          requer_confirmacao_leitura?: boolean
          reuniao_data?: string | null
          reuniao_local?: string | null
          status?: Database["public"]["Enums"]["notif_status"]
          tipo?: Database["public"]["Enums"]["notif_tipo"]
          titulo: string
          updated_at?: string
        }
        Update: {
          agenda_id?: string | null
          aluno_id?: string | null
          categoria?: Database["public"]["Enums"]["notif_categoria"]
          categoria_custom_id?: string | null
          created_at?: string
          criado_por?: string
          descricao?: string
          enviar_email?: boolean
          enviar_whatsapp?: boolean
          id?: string
          prazo?: string | null
          prioridade?: Database["public"]["Enums"]["notif_prioridade"]
          requer_confirmacao_leitura?: boolean
          reuniao_data?: string | null
          reuniao_local?: string | null
          status?: Database["public"]["Enums"]["notif_status"]
          tipo?: Database["public"]["Enums"]["notif_tipo"]
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      pagamento_parcelas: {
        Row: {
          comprovante_url: string | null
          created_at: string
          data_pagamento: string | null
          forma_pagamento: string | null
          id: string
          numero: number
          observacoes: string | null
          pagamento_id: string
          status: string
          updated_at: string
          valor: number
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          comprovante_url?: string | null
          created_at?: string
          data_pagamento?: string | null
          forma_pagamento?: string | null
          id?: string
          numero: number
          observacoes?: string | null
          pagamento_id: string
          status?: string
          updated_at?: string
          valor?: number
          vencimento: string
        }
        Update: {
          comprovante_url?: string | null
          created_at?: string
          data_pagamento?: string | null
          forma_pagamento?: string | null
          id?: string
          numero?: number
          observacoes?: string | null
          pagamento_id?: string
          status?: string
          updated_at?: string
          valor?: number
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "pagamento_parcelas_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      pagamentos: {
        Row: {
          aluno_id: string
          created_at: string
          forma_pagamento: string | null
          id: string
          observacoes: string | null
          parcelas_qtd: number
          plano_id: string | null
          status: string
          updated_at: string
          valor_total: number
          venda_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          parcelas_qtd?: number
          plano_id?: string | null
          status?: string
          updated_at?: string
          valor_total?: number
          venda_id: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          parcelas_qtd?: number
          plano_id?: string | null
          status?: string
          updated_at?: string
          valor_total?: number
          venda_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "pagamentos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "v_planos_base"
            referencedColumns: ["plano_id"]
          },
          {
            foreignKeyName: "pagamentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_cancelamentos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "pagamentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_vendas_resumo"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "pagamentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_servicos"
            referencedColumns: ["venda_id"]
          },
        ]
      }
      pagamentos_rede: {
        Row: {
          amount: number
          authorization_code: string | null
          cobranca_id: string | null
          created_at: string
          created_by: string | null
          id: string
          idempotency_key: string | null
          installments: number
          kind: string
          mensalidade_2027_id: string | null
          motivo_estorno: string | null
          nsu: string | null
          pedido_id: string | null
          proposta_id: string | null
          raw_response: Json | null
          return_code: string | null
          return_message: string | null
          status: string
          tid: string | null
          venda_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          authorization_code?: string | null
          cobranca_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          idempotency_key?: string | null
          installments?: number
          kind?: string
          mensalidade_2027_id?: string | null
          motivo_estorno?: string | null
          nsu?: string | null
          pedido_id?: string | null
          proposta_id?: string | null
          raw_response?: Json | null
          return_code?: string | null
          return_message?: string | null
          status?: string
          tid?: string | null
          venda_id?: string | null
        }
        Update: {
          amount?: number
          authorization_code?: string | null
          cobranca_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          idempotency_key?: string | null
          installments?: number
          kind?: string
          mensalidade_2027_id?: string | null
          motivo_estorno?: string | null
          nsu?: string | null
          pedido_id?: string | null
          proposta_id?: string | null
          raw_response?: Json | null
          return_code?: string | null
          return_message?: string | null
          status?: string
          tid?: string | null
          venda_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_rede_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "cobrancas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_rede_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_cartao_parcelado"
            referencedColumns: ["cobranca_id"]
          },
          {
            foreignKeyName: "pagamentos_rede_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_mensalidades"
            referencedColumns: ["cobranca_id"]
          },
          {
            foreignKeyName: "pagamentos_rede_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_rede_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_produtos"
            referencedColumns: ["pedido_id"]
          },
          {
            foreignKeyName: "pagamentos_rede_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_cancelamentos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "pagamentos_rede_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_vendas_resumo"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "pagamentos_rede_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_rede_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_servicos"
            referencedColumns: ["venda_id"]
          },
        ]
      }
      parceiros: {
        Row: {
          ativo: boolean
          categoria: string
          created_at: string
          data_fim_parceria: string | null
          data_inicio_parceria: string
          descricao: string | null
          email_login: string | null
          endereco: string | null
          id: string
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          modo_validacao: Database["public"]["Enums"]["parceiro_modo_validacao"]
          nome: string
          pontuacao_engajamento: number
          responsavel_contato: string | null
          responsavel_nome: string | null
          senha_hash: string | null
          ultimo_acesso: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria: string
          created_at?: string
          data_fim_parceria?: string | null
          data_inicio_parceria?: string
          descricao?: string | null
          email_login?: string | null
          endereco?: string | null
          id?: string
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          modo_validacao?: Database["public"]["Enums"]["parceiro_modo_validacao"]
          nome: string
          pontuacao_engajamento?: number
          responsavel_contato?: string | null
          responsavel_nome?: string | null
          senha_hash?: string | null
          ultimo_acesso?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          ativo?: boolean
          categoria?: string
          created_at?: string
          data_fim_parceria?: string | null
          data_inicio_parceria?: string
          descricao?: string | null
          email_login?: string | null
          endereco?: string | null
          id?: string
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          modo_validacao?: Database["public"]["Enums"]["parceiro_modo_validacao"]
          nome?: string
          pontuacao_engajamento?: number
          responsavel_contato?: string | null
          responsavel_nome?: string | null
          senha_hash?: string | null
          ultimo_acesso?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      pedido_itens: {
        Row: {
          created_at: string
          entregue_em: string | null
          entregue_por: string | null
          id: string
          pedido_id: string
          preco_unitario_snapshot: number
          quantidade: number
          variante_entregue_id: string | null
          variante_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entregue_em?: string | null
          entregue_por?: string | null
          id?: string
          pedido_id: string
          preco_unitario_snapshot: number
          quantidade: number
          variante_entregue_id?: string | null
          variante_id: string
        }
        Update: {
          created_at?: string
          entregue_em?: string | null
          entregue_por?: string | null
          id?: string
          pedido_id?: string
          preco_unitario_snapshot?: number
          quantidade?: number
          variante_entregue_id?: string | null
          variante_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pedido_itens_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_produtos"
            referencedColumns: ["pedido_id"]
          },
          {
            foreignKeyName: "pedido_itens_variante_entregue_id_fkey"
            columns: ["variante_entregue_id"]
            isOneToOne: false
            referencedRelation: "produtos_variantes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_variante_id_fkey"
            columns: ["variante_id"]
            isOneToOne: false
            referencedRelation: "produtos_variantes"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos: {
        Row: {
          aluno_id: string | null
          brinde_escolhido: string | null
          cobranca_id: string | null
          cpf: string
          created_at: string
          desconto: number
          eh_encomenda: boolean
          email: string
          estornado_em: string | null
          estornado_por: string | null
          estorno_detalhe: Json | null
          forma_pagamento: string | null
          id: string
          idempotency_key: string | null
          nome: string
          nota_fiscal_status: string
          promocao_id: string | null
          retirado_em: string | null
          status: string
          telefone: string
          updated_at: string
          valor_final: number
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          brinde_escolhido?: string | null
          cobranca_id?: string | null
          cpf: string
          created_at?: string
          desconto?: number
          eh_encomenda?: boolean
          email: string
          estornado_em?: string | null
          estornado_por?: string | null
          estorno_detalhe?: Json | null
          forma_pagamento?: string | null
          id?: string
          idempotency_key?: string | null
          nome: string
          nota_fiscal_status?: string
          promocao_id?: string | null
          retirado_em?: string | null
          status?: string
          telefone: string
          updated_at?: string
          valor_final: number
          valor_total: number
        }
        Update: {
          aluno_id?: string | null
          brinde_escolhido?: string | null
          cobranca_id?: string | null
          cpf?: string
          created_at?: string
          desconto?: number
          eh_encomenda?: boolean
          email?: string
          estornado_em?: string | null
          estornado_por?: string | null
          estorno_detalhe?: Json | null
          forma_pagamento?: string | null
          id?: string
          idempotency_key?: string | null
          nome?: string
          nota_fiscal_status?: string
          promocao_id?: string | null
          retirado_em?: string | null
          status?: string
          telefone?: string
          updated_at?: string
          valor_final?: number
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "pedidos_promocao_id_fkey"
            columns: ["promocao_id"]
            isOneToOne: false
            referencedRelation: "promocoes"
            referencedColumns: ["id"]
          },
        ]
      }
      pipedrive_stage_mapping: {
        Row: {
          created_at: string
          fortem_stage_id: string
          pipedrive_stage_id: number
          pipedrive_stage_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fortem_stage_id: string
          pipedrive_stage_id: number
          pipedrive_stage_name?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          fortem_stage_id?: string
          pipedrive_stage_id?: number
          pipedrive_stage_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipedrive_stage_mapping_fortem_stage_id_fkey"
            columns: ["fortem_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_funnels: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          is_system: boolean
          label: string
          position: number
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_system?: boolean
          label: string
          position?: number
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_system?: boolean
          label?: string
          position?: number
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      pipeline_metadata: {
        Row: {
          aluno_id: string
          created_at: string
          data_prevista_fechamento: string | null
          last_contact_at: string | null
          next_followup_at: string | null
          notas: string | null
          origem_lead: string | null
          pipedrive_deal_id: string | null
          pipedrive_imported_at: string | null
          pipedrive_person_id: string | null
          plano_interesse: string | null
          probabilidade_fechamento: number | null
          responsavel_comercial_id: string | null
          temperatura_lead: string | null
          updated_at: string
          valor_estimado_plano: number | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          data_prevista_fechamento?: string | null
          last_contact_at?: string | null
          next_followup_at?: string | null
          notas?: string | null
          origem_lead?: string | null
          pipedrive_deal_id?: string | null
          pipedrive_imported_at?: string | null
          pipedrive_person_id?: string | null
          plano_interesse?: string | null
          probabilidade_fechamento?: number | null
          responsavel_comercial_id?: string | null
          temperatura_lead?: string | null
          updated_at?: string
          valor_estimado_plano?: number | null
        }
        Update: {
          aluno_id?: string
          created_at?: string
          data_prevista_fechamento?: string | null
          last_contact_at?: string | null
          next_followup_at?: string | null
          notas?: string | null
          origem_lead?: string | null
          pipedrive_deal_id?: string | null
          pipedrive_imported_at?: string | null
          pipedrive_person_id?: string | null
          plano_interesse?: string | null
          probabilidade_fechamento?: number | null
          responsavel_comercial_id?: string | null
          temperatura_lead?: string | null
          updated_at?: string
          valor_estimado_plano?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_metadata_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_metadata_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      pipeline_movements: {
        Row: {
          aluno_id: string
          created_at: string
          from_stage_id: string | null
          id: string
          moved_at: string
          moved_by_user_id: string | null
          notes: string | null
          source: Database["public"]["Enums"]["pipeline_movement_source"]
          time_in_previous_stage: string | null
          to_stage_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          from_stage_id?: string | null
          id?: string
          moved_at?: string
          moved_by_user_id?: string | null
          notes?: string | null
          source?: Database["public"]["Enums"]["pipeline_movement_source"]
          time_in_previous_stage?: string | null
          to_stage_id: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          from_stage_id?: string | null
          id?: string
          moved_at?: string
          moved_by_user_id?: string | null
          notes?: string | null
          source?: Database["public"]["Enums"]["pipeline_movement_source"]
          time_in_previous_stage?: string | null
          to_stage_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_movements_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_movements_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "pipeline_movements_from_stage_id_fkey"
            columns: ["from_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_movements_to_stage_id_fkey"
            columns: ["to_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_stages: {
        Row: {
          color: string
          created_at: string
          funnel_id: string
          id: string
          is_active: boolean
          name: string
          position: number
          probabilidade: number | null
          sla_dias: number | null
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          funnel_id: string
          id?: string
          is_active?: boolean
          name: string
          position: number
          probabilidade?: number | null
          sla_dias?: number | null
        }
        Update: {
          color?: string
          created_at?: string
          funnel_id?: string
          id?: string
          is_active?: boolean
          name?: string
          position?: number
          probabilidade?: number | null
          sla_dias?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_stages_funnel_id_fkey"
            columns: ["funnel_id"]
            isOneToOne: false
            referencedRelation: "pipeline_funnels"
            referencedColumns: ["id"]
          },
        ]
      }
      pix_aut_ciclos: {
        Row: {
          aluno_id: string
          composicao: NonNullable<Json>
          created_at: string
          enviado_em: string | null
          grupo_id: string
          id: string
          liquidado_em: string | null
          modo: string
          status: string
          tentativas: number
          txid: string | null
          ultimo_erro: string | null
          updated_at: string
          valor: number
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          composicao?: NonNullable<Json>
          created_at?: string
          enviado_em?: string | null
          grupo_id: string
          id?: string
          liquidado_em?: string | null
          modo: string
          status: string
          tentativas?: number
          txid?: string | null
          ultimo_erro?: string | null
          updated_at?: string
          valor: number
          vencimento: string
        }
        Update: {
          aluno_id?: string
          composicao?: NonNullable<Json>
          created_at?: string
          enviado_em?: string | null
          grupo_id?: string
          id?: string
          liquidado_em?: string | null
          modo?: string
          status?: string
          tentativas?: number
          txid?: string | null
          ultimo_erro?: string | null
          updated_at?: string
          valor?: number
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "pix_aut_ciclos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_aut_ciclos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "pix_aut_ciclos_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "pix_aut_grupos"
            referencedColumns: ["id"]
          },
        ]
      }
      pix_aut_grupos: {
        Row: {
          aluno_id: string
          autorizado_em: string | null
          cancelado_em: string | null
          codigo_expira_em: string | null
          codigos_gerados: number
          created_at: string
          criado_por: string | null
          dia_debito: string | null
          id: string
          motivo: string | null
          recorrencia_id: string | null
          status: string
          updated_at: string
          valor_soma: number
          valor_teto: number
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          autorizado_em?: string | null
          cancelado_em?: string | null
          codigo_expira_em?: string | null
          codigos_gerados?: number
          created_at?: string
          criado_por?: string | null
          dia_debito?: string | null
          id?: string
          motivo?: string | null
          recorrencia_id?: string | null
          status?: string
          updated_at?: string
          valor_soma: number
          valor_teto: number
        }
        Update: {
          aluno_id?: string
          autorizado_em?: string | null
          cancelado_em?: string | null
          codigo_expira_em?: string | null
          codigos_gerados?: number
          created_at?: string
          criado_por?: string | null
          dia_debito?: string | null
          id?: string
          motivo?: string | null
          recorrencia_id?: string | null
          status?: string
          updated_at?: string
          valor_soma?: number
          valor_teto?: number
        }
        Relationships: [
          {
            foreignKeyName: "pix_aut_grupos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_aut_grupos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "pix_aut_grupos_recorrencia_id_fkey"
            columns: ["recorrencia_id"]
            isOneToOne: false
            referencedRelation: "pix_recorrencias"
            referencedColumns: ["id"]
          },
        ]
      }
      pix_aut_imediatas: {
        Row: {
          aluno_id: string
          composicao: NonNullable<Json>
          created_at: string
          criado_por: string | null
          data_pagamento: string | null
          e2e_id: string | null
          expira_em: string
          finalidade: string
          grupo_id: string
          id: string
          liquidado_em: string | null
          mes: string
          pix_copia_cola: string | null
          status: string
          txid: string
          ultimo_erro: string | null
          updated_at: string
          valor: number
          valor_pago: number | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          composicao?: NonNullable<Json>
          created_at?: string
          criado_por?: string | null
          data_pagamento?: string | null
          e2e_id?: string | null
          expira_em: string
          finalidade?: string
          grupo_id: string
          id?: string
          liquidado_em?: string | null
          mes: string
          pix_copia_cola?: string | null
          status: string
          txid: string
          ultimo_erro?: string | null
          updated_at?: string
          valor: number
          valor_pago?: number | null
        }
        Update: {
          aluno_id?: string
          composicao?: NonNullable<Json>
          created_at?: string
          criado_por?: string | null
          data_pagamento?: string | null
          e2e_id?: string | null
          expira_em?: string
          finalidade?: string
          grupo_id?: string
          id?: string
          liquidado_em?: string | null
          mes?: string
          pix_copia_cola?: string | null
          status?: string
          txid?: string
          ultimo_erro?: string | null
          updated_at?: string
          valor?: number
          valor_pago?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pix_aut_imediatas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_aut_imediatas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "pix_aut_imediatas_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "pix_aut_grupos"
            referencedColumns: ["id"]
          },
        ]
      }
      pix_aut_itens: {
        Row: {
          aluno_id: string
          ativo_ate: string | null
          ativo_desde: string
          contrato_id: string | null
          created_at: string
          descricao: string | null
          forma_anterior: string | null
          grupo_id: string
          id: string
          item_tipo: string
          plano_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          ativo_ate?: string | null
          ativo_desde?: string
          contrato_id?: string | null
          created_at?: string
          descricao?: string | null
          forma_anterior?: string | null
          grupo_id: string
          id?: string
          item_tipo: string
          plano_id?: string | null
          valor: number
        }
        Update: {
          aluno_id?: string
          ativo_ate?: string | null
          ativo_desde?: string
          contrato_id?: string | null
          created_at?: string
          descricao?: string | null
          forma_anterior?: string | null
          grupo_id?: string
          id?: string
          item_tipo?: string
          plano_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pix_aut_itens_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_aut_itens_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "pix_aut_itens_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_aut_itens_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "vw_contratos_vencendo"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "pix_aut_itens_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "pix_aut_grupos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_aut_itens_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_aut_itens_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "v_planos_base"
            referencedColumns: ["plano_id"]
          },
        ]
      }
      pix_aut_renovacoes: {
        Row: {
          ativada_em: string | null
          contrato_novo_id: string | null
          created_at: string
          grupo_id: string
          id: string
          inicio: string
          plano_anterior_id: string
          plano_novo_id: string
          venda_id: string
        }
        ComputedFields: never
        Insert: {
          ativada_em?: string | null
          contrato_novo_id?: string | null
          created_at?: string
          grupo_id: string
          id?: string
          inicio: string
          plano_anterior_id: string
          plano_novo_id: string
          venda_id: string
        }
        Update: {
          ativada_em?: string | null
          contrato_novo_id?: string | null
          created_at?: string
          grupo_id?: string
          id?: string
          inicio?: string
          plano_anterior_id?: string
          plano_novo_id?: string
          venda_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pix_aut_renovacoes_contrato_novo_id_fkey"
            columns: ["contrato_novo_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_aut_renovacoes_contrato_novo_id_fkey"
            columns: ["contrato_novo_id"]
            isOneToOne: false
            referencedRelation: "vw_contratos_vencendo"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "pix_aut_renovacoes_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "pix_aut_grupos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_aut_renovacoes_plano_anterior_id_fkey"
            columns: ["plano_anterior_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_aut_renovacoes_plano_anterior_id_fkey"
            columns: ["plano_anterior_id"]
            isOneToOne: false
            referencedRelation: "v_planos_base"
            referencedColumns: ["plano_id"]
          },
          {
            foreignKeyName: "pix_aut_renovacoes_plano_novo_id_fkey"
            columns: ["plano_novo_id"]
            isOneToOne: true
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_aut_renovacoes_plano_novo_id_fkey"
            columns: ["plano_novo_id"]
            isOneToOne: true
            referencedRelation: "v_planos_base"
            referencedColumns: ["plano_id"]
          },
          {
            foreignKeyName: "pix_aut_renovacoes_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_cancelamentos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "pix_aut_renovacoes_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_vendas_resumo"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "pix_aut_renovacoes_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_aut_renovacoes_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_servicos"
            referencedColumns: ["venda_id"]
          },
        ]
      }
      pix_cobrancas: {
        Row: {
          aluno_id: string | null
          corrida_venda_id: string | null
          created_at: string
          data_vencimento: string | null
          descricao: string | null
          id: string
          id_rec: string | null
          liquidado_em: string | null
          motivo_rejeicao: string | null
          pagamento_id: string | null
          pedido_id: string | null
          pix_aut_imediata_id: string | null
          proposta_id: string | null
          raw_response: Json | null
          status: string
          txid: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          corrida_venda_id?: string | null
          created_at?: string
          data_vencimento?: string | null
          descricao?: string | null
          id?: string
          id_rec?: string | null
          liquidado_em?: string | null
          motivo_rejeicao?: string | null
          pagamento_id?: string | null
          pedido_id?: string | null
          pix_aut_imediata_id?: string | null
          proposta_id?: string | null
          raw_response?: Json | null
          status?: string
          txid: string
          updated_at?: string
          valor: number
        }
        Update: {
          aluno_id?: string | null
          corrida_venda_id?: string | null
          created_at?: string
          data_vencimento?: string | null
          descricao?: string | null
          id?: string
          id_rec?: string | null
          liquidado_em?: string | null
          motivo_rejeicao?: string | null
          pagamento_id?: string | null
          pedido_id?: string | null
          pix_aut_imediata_id?: string | null
          proposta_id?: string | null
          raw_response?: Json | null
          status?: string
          txid?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pix_cobrancas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_cobrancas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "pix_cobrancas_corrida_venda_id_fkey"
            columns: ["corrida_venda_id"]
            isOneToOne: false
            referencedRelation: "v_cancelamentos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "pix_cobrancas_corrida_venda_id_fkey"
            columns: ["corrida_venda_id"]
            isOneToOne: false
            referencedRelation: "v_vendas_resumo"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "pix_cobrancas_corrida_venda_id_fkey"
            columns: ["corrida_venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_cobrancas_corrida_venda_id_fkey"
            columns: ["corrida_venda_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_servicos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "pix_cobrancas_id_rec_fkey"
            columns: ["id_rec"]
            isOneToOne: false
            referencedRelation: "pix_recorrencias"
            referencedColumns: ["id_rec"]
          },
          {
            foreignKeyName: "pix_cobrancas_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_cobrancas_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_cobrancas_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_produtos"
            referencedColumns: ["pedido_id"]
          },
          {
            foreignKeyName: "pix_cobrancas_pix_aut_imediata_id_fkey"
            columns: ["pix_aut_imediata_id"]
            isOneToOne: false
            referencedRelation: "pix_aut_imediatas"
            referencedColumns: ["id"]
          },
        ]
      }
      pix_recorrencias: {
        Row: {
          aluno_id: string
          codigo_expira_em: string | null
          codigo_numero: number | null
          contrato_id: string | null
          created_at: string
          data_fim: string | null
          data_inicio: string
          id: string
          id_rec: string
          id_solic_rec: string | null
          motivo_cancelamento: string | null
          origem: string
          periodicidade: string
          politica_retentativa: string
          proposta_id: string | null
          raw_response: Json | null
          status: string
          updated_at: string
          valor_minimo: number
          venda_id: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          codigo_expira_em?: string | null
          codigo_numero?: number | null
          contrato_id?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio: string
          id?: string
          id_rec: string
          id_solic_rec?: string | null
          motivo_cancelamento?: string | null
          origem?: string
          periodicidade?: string
          politica_retentativa?: string
          proposta_id?: string | null
          raw_response?: Json | null
          status?: string
          updated_at?: string
          valor_minimo: number
          venda_id?: string | null
        }
        Update: {
          aluno_id?: string
          codigo_expira_em?: string | null
          codigo_numero?: number | null
          contrato_id?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          id?: string
          id_rec?: string
          id_solic_rec?: string | null
          motivo_cancelamento?: string | null
          origem?: string
          periodicidade?: string
          politica_retentativa?: string
          proposta_id?: string | null
          raw_response?: Json | null
          status?: string
          updated_at?: string
          valor_minimo?: number
          venda_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pix_recorrencias_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_recorrencias_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "pix_recorrencias_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pix_recorrencias_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "vw_contratos_vencendo"
            referencedColumns: ["contrato_id"]
          },
          {
            foreignKeyName: "pix_recorrencias_proposta_id_fkey"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas_planos_2027"
            referencedColumns: ["id"]
          },
        ]
      }
      plano_brindes_entregas: {
        Row: {
          aluno_id: string
          created_at: string
          entregue_em: string
          entregue_por: string | null
          id: string
          item: string
          observacoes: string | null
          plano_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          entregue_em?: string
          entregue_por?: string | null
          id?: string
          item: string
          observacoes?: string | null
          plano_id: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          entregue_em?: string
          entregue_por?: string | null
          id?: string
          item?: string
          observacoes?: string | null
          plano_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plano_brindes_entregas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plano_brindes_entregas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "plano_brindes_entregas_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plano_brindes_entregas_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "v_planos_base"
            referencedColumns: ["plano_id"]
          },
        ]
      }
      planos: {
        Row: {
          aluno_id: string
          atividade: string
          ativo: boolean
          cartao_token_id: string | null
          catalogo_id: string | null
          created_at: string
          data_fim: string | null
          data_inicio: string
          desconto_recorrente: number
          duracao_meses: number
          forma_pagamento_padrao: string | null
          id: string
          observacoes: string | null
          parcelas_padrao: number
          plano_codigo: string | null
          proxima_renovacao: string | null
          renovacao_automatica: boolean
          servicos: string[] | null
          tipo: string
          updated_at: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          atividade?: string
          ativo?: boolean
          cartao_token_id?: string | null
          catalogo_id?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio: string
          desconto_recorrente?: number
          duracao_meses?: number
          forma_pagamento_padrao?: string | null
          id?: string
          observacoes?: string | null
          parcelas_padrao?: number
          plano_codigo?: string | null
          proxima_renovacao?: string | null
          renovacao_automatica?: boolean
          servicos?: string[] | null
          tipo: string
          updated_at?: string
          valor?: number | null
        }
        Update: {
          aluno_id?: string
          atividade?: string
          ativo?: boolean
          cartao_token_id?: string | null
          catalogo_id?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          desconto_recorrente?: number
          duracao_meses?: number
          forma_pagamento_padrao?: string | null
          id?: string
          observacoes?: string | null
          parcelas_padrao?: number
          plano_codigo?: string | null
          proxima_renovacao?: string | null
          renovacao_automatica?: boolean
          servicos?: string[] | null
          tipo?: string
          updated_at?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "planos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "planos_cartao_token_id_fkey"
            columns: ["cartao_token_id"]
            isOneToOne: false
            referencedRelation: "cartoes_salvos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planos_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "planos_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      planos_2027_email_envios: {
        Row: {
          dados: NonNullable<Json>
          enviado_em: string | null
          erro: string | null
          evento: string
          id: string
          proposta_id: string
          reservado_em: string
          status: string
        }
        ComputedFields: never
        Insert: {
          dados: NonNullable<Json>
          enviado_em?: string | null
          erro?: string | null
          evento: string
          id?: string
          proposta_id: string
          reservado_em?: string
          status?: string
        }
        Update: {
          dados?: NonNullable<Json>
          enviado_em?: string | null
          erro?: string | null
          evento?: string
          id?: string
          proposta_id?: string
          reservado_em?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "planos_2027_email_envios_proposta_id_fkey"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas_planos_2027"
            referencedColumns: ["id"]
          },
        ]
      }
      planos_2027_mensalidades: {
        Row: {
          baixa_manual_forma: string | null
          baixa_manual_por: string | null
          cobranca_id: string | null
          competencia: string
          contrato_id: string | null
          created_at: string
          id: string
          meio: string
          motivo: string | null
          notificacao_inadimplencia_id: string | null
          numero: number
          pago_em: string | null
          pix_cobranca_id: string | null
          pix_recorrencia_id: string | null
          proposta_id: string | null
          proxima_tentativa_em: string | null
          referencia: string | null
          simulado: boolean
          status: string
          tentativas: number
          tid: string | null
          tokenizacao_id: string | null
          updated_at: string
          valor_centavos: number
          vencimento: string
          venda_origem_id: string | null
        }
        ComputedFields: never
        Insert: {
          baixa_manual_forma?: string | null
          baixa_manual_por?: string | null
          cobranca_id?: string | null
          competencia: string
          contrato_id?: string | null
          created_at?: string
          id?: string
          meio?: string
          motivo?: string | null
          notificacao_inadimplencia_id?: string | null
          numero: number
          pago_em?: string | null
          pix_cobranca_id?: string | null
          pix_recorrencia_id?: string | null
          proposta_id?: string | null
          proxima_tentativa_em?: string | null
          referencia?: string | null
          simulado?: boolean
          status?: string
          tentativas?: number
          tid?: string | null
          tokenizacao_id?: string | null
          updated_at?: string
          valor_centavos: number
          vencimento: string
          venda_origem_id?: string | null
        }
        Update: {
          baixa_manual_forma?: string | null
          baixa_manual_por?: string | null
          cobranca_id?: string | null
          competencia?: string
          contrato_id?: string | null
          created_at?: string
          id?: string
          meio?: string
          motivo?: string | null
          notificacao_inadimplencia_id?: string | null
          numero?: number
          pago_em?: string | null
          pix_cobranca_id?: string | null
          pix_recorrencia_id?: string | null
          proposta_id?: string | null
          proxima_tentativa_em?: string | null
          referencia?: string | null
          simulado?: boolean
          status?: string
          tentativas?: number
          tid?: string | null
          tokenizacao_id?: string | null
          updated_at?: string
          valor_centavos?: number
          vencimento?: string
          venda_origem_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "planos_2027_mensalidades_pix_cobranca_id_fkey"
            columns: ["pix_cobranca_id"]
            isOneToOne: true
            referencedRelation: "pix_cobrancas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planos_2027_mensalidades_pix_recorrencia_id_fkey"
            columns: ["pix_recorrencia_id"]
            isOneToOne: false
            referencedRelation: "pix_recorrencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planos_2027_mensalidades_proposta_id_fkey"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas_planos_2027"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planos_2027_mensalidades_tokenizacao_id_fkey"
            columns: ["tokenizacao_id"]
            isOneToOne: false
            referencedRelation: "rede_tokenizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planos_2027_mensalidades_venda_origem_id_fkey"
            columns: ["venda_origem_id"]
            isOneToOne: false
            referencedRelation: "v_cancelamentos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "planos_2027_mensalidades_venda_origem_id_fkey"
            columns: ["venda_origem_id"]
            isOneToOne: false
            referencedRelation: "v_vendas_resumo"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "planos_2027_mensalidades_venda_origem_id_fkey"
            columns: ["venda_origem_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planos_2027_mensalidades_venda_origem_id_fkey"
            columns: ["venda_origem_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_servicos"
            referencedColumns: ["venda_id"]
          },
        ]
      }
      planos_2027_pagamentos_avulsos: {
        Row: {
          aceite_plano_id: string
          aceito_em: string
          cancelamento_no_aceite: string | null
          created_at: string
          erro: string | null
          finalidade: string
          forma: string
          id: string
          itens: NonNullable<Json>
          origem: string
          pago_em: string | null
          parcelas: number
          proposta_id: string
          retomar_ate: string
          revisao: number
          simulado: boolean
          status: string
          tentativa_aprovada_id: string | null
          termo_hash: string
          termo_texto: string
          termo_versao: number
          updated_at: string
          user_agent: string | null
          valor_centavos: number
          venda_ids: string[]
          vendido_em: string | null
        }
        ComputedFields: never
        Insert: {
          aceite_plano_id: string
          aceito_em?: string
          cancelamento_no_aceite?: string | null
          created_at?: string
          erro?: string | null
          finalidade?: string
          forma: string
          id?: string
          itens: NonNullable<Json>
          origem?: string
          pago_em?: string | null
          parcelas: number
          proposta_id: string
          retomar_ate?: string
          revisao: number
          simulado?: boolean
          status?: string
          tentativa_aprovada_id?: string | null
          termo_hash: string
          termo_texto: string
          termo_versao?: number
          updated_at?: string
          user_agent?: string | null
          valor_centavos: number
          venda_ids?: string[]
          vendido_em?: string | null
        }
        Update: {
          aceite_plano_id?: string
          aceito_em?: string
          cancelamento_no_aceite?: string | null
          created_at?: string
          erro?: string | null
          finalidade?: string
          forma?: string
          id?: string
          itens?: NonNullable<Json>
          origem?: string
          pago_em?: string | null
          parcelas?: number
          proposta_id?: string
          retomar_ate?: string
          revisao?: number
          simulado?: boolean
          status?: string
          tentativa_aprovada_id?: string | null
          termo_hash?: string
          termo_texto?: string
          termo_versao?: number
          updated_at?: string
          user_agent?: string | null
          valor_centavos?: number
          venda_ids?: string[]
          vendido_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consultas_tentativa_aprovada_fk"
            columns: ["tentativa_aprovada_id"]
            isOneToOne: false
            referencedRelation: "checkout_2027_tentativas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planos_2027_pagamentos_avulsos_aceite_plano_id_fkey"
            columns: ["aceite_plano_id"]
            isOneToOne: false
            referencedRelation: "propostas_2027_aceites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planos_2027_pagamentos_avulsos_proposta_id_fkey"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas_planos_2027"
            referencedColumns: ["id"]
          },
        ]
      }
      planos_catalogo: {
        Row: {
          agregadora_requerida: string | null
          atividade: string
          ativo: boolean
          avaliacoes_funcionais_meses: number[] | null
          bota_compressao_mes: number
          brindes: Json | null
          codigo: string | null
          cor: string | null
          created_at: string
          familia: string | null
          fidelidade_meses: number
          frequencia: Database["public"]["Enums"]["plano_frequencia"]
          id: string
          ilimitado: boolean
          liberacao_creditos: string | null
          licenca_dias: number | null
          modalidade_cobranca: string | null
          nivel_clube: string | null
          nome: string
          nome_exibicao: string | null
          periodo_meses: number
          permite_fixar_horario: boolean
          plano_base_requerido: string | null
          preco_fixo_ciclos: number | null
          quantidade_creditos: number | null
          reposicao_saldo_pct: number
          taxa_recorrencia: number
          updated_at: string
          valor: number
          vendavel_ate: string | null
          vendavel_desde: string | null
          versao: number | null
        }
        ComputedFields: never
        Insert: {
          agregadora_requerida?: string | null
          atividade?: string
          ativo?: boolean
          avaliacoes_funcionais_meses?: number[] | null
          bota_compressao_mes?: number
          brindes?: Json | null
          codigo?: string | null
          cor?: string | null
          created_at?: string
          familia?: string | null
          fidelidade_meses?: number
          frequencia?: Database["public"]["Enums"]["plano_frequencia"]
          id?: string
          ilimitado?: boolean
          liberacao_creditos?: string | null
          licenca_dias?: number | null
          modalidade_cobranca?: string | null
          nivel_clube?: string | null
          nome: string
          nome_exibicao?: string | null
          periodo_meses?: number
          permite_fixar_horario?: boolean
          plano_base_requerido?: string | null
          preco_fixo_ciclos?: number | null
          quantidade_creditos?: number | null
          reposicao_saldo_pct?: number
          taxa_recorrencia?: number
          updated_at?: string
          valor?: number
          vendavel_ate?: string | null
          vendavel_desde?: string | null
          versao?: number | null
        }
        Update: {
          agregadora_requerida?: string | null
          atividade?: string
          ativo?: boolean
          avaliacoes_funcionais_meses?: number[] | null
          bota_compressao_mes?: number
          brindes?: Json | null
          codigo?: string | null
          cor?: string | null
          created_at?: string
          familia?: string | null
          fidelidade_meses?: number
          frequencia?: Database["public"]["Enums"]["plano_frequencia"]
          id?: string
          ilimitado?: boolean
          liberacao_creditos?: string | null
          licenca_dias?: number | null
          modalidade_cobranca?: string | null
          nivel_clube?: string | null
          nome?: string
          nome_exibicao?: string | null
          periodo_meses?: number
          permite_fixar_horario?: boolean
          plano_base_requerido?: string | null
          preco_fixo_ciclos?: number | null
          quantidade_creditos?: number | null
          reposicao_saldo_pct?: number
          taxa_recorrencia?: number
          updated_at?: string
          valor?: number
          vendavel_ate?: string | null
          vendavel_desde?: string | null
          versao?: number | null
        }
        Relationships: []
      }
      planos_recorrencia_cron_hash: {
        Row: {
          criado_em: string
          id: number
          sha256: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: number
          sha256: string
        }
        Update: {
          criado_em?: string
          id?: number
          sha256?: string
        }
        Relationships: []
      }
      planos_turnstile_passes: {
        Row: {
          consumido_em: string | null
          criado_em: string
          expira_em: string
          id: string
        }
        ComputedFields: never
        Insert: {
          consumido_em?: string | null
          criado_em?: string
          expira_em?: string
          id?: string
        }
        Update: {
          consumido_em?: string | null
          criado_em?: string
          expira_em?: string
          id?: string
        }
        Relationships: []
      }
      planos_verificacoes: {
        Row: {
          aluno_id: string
          codigo_hash: string
          consumido_em: string | null
          created_at: string
          email: string
          expira_em: string
          id: string
          tentativas: number
          validado_em: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          codigo_hash: string
          consumido_em?: string | null
          created_at?: string
          email: string
          expira_em?: string
          id?: string
          tentativas?: number
          validado_em?: string | null
        }
        Update: {
          aluno_id?: string
          codigo_hash?: string
          consumido_em?: string | null
          created_at?: string
          email?: string
          expira_em?: string
          id?: string
          tentativas?: number
          validado_em?: string | null
        }
        Relationships: []
      }
      ponto_acordos_intervalo: {
        Row: {
          aceite_digital_em: string | null
          aceite_ip: string | null
          ativo: boolean
          created_at: string
          created_by: string | null
          documento_path: string | null
          documento_url: string | null
          id: string
          observacoes: string | null
          tipo: Database["public"]["Enums"]["tipo_acordo_intervalo"]
          updated_at: string
          usuario_id: string
          vigencia_fim: string | null
          vigencia_inicio: string
        }
        ComputedFields: never
        Insert: {
          aceite_digital_em?: string | null
          aceite_ip?: string | null
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          documento_path?: string | null
          documento_url?: string | null
          id?: string
          observacoes?: string | null
          tipo: Database["public"]["Enums"]["tipo_acordo_intervalo"]
          updated_at?: string
          usuario_id: string
          vigencia_fim?: string | null
          vigencia_inicio: string
        }
        Update: {
          aceite_digital_em?: string | null
          aceite_ip?: string | null
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          documento_path?: string | null
          documento_url?: string | null
          id?: string
          observacoes?: string | null
          tipo?: Database["public"]["Enums"]["tipo_acordo_intervalo"]
          updated_at?: string
          usuario_id?: string
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Relationships: []
      }
      ponto_ajustes_log: {
        Row: {
          campo: string
          created_at: string
          id: string
          jornada_id: string
          motivo: string
          responsavel_id: string
          usuario_alvo_id: string
          valor_antes: string | null
          valor_depois: string | null
        }
        ComputedFields: never
        Insert: {
          campo: string
          created_at?: string
          id?: string
          jornada_id: string
          motivo: string
          responsavel_id: string
          usuario_alvo_id: string
          valor_antes?: string | null
          valor_depois?: string | null
        }
        Update: {
          campo?: string
          created_at?: string
          id?: string
          jornada_id?: string
          motivo?: string
          responsavel_id?: string
          usuario_alvo_id?: string
          valor_antes?: string | null
          valor_depois?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ponto_ajustes_log_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "ponto_jornadas"
            referencedColumns: ["id"]
          },
        ]
      }
      ponto_atividades_especiais: {
        Row: {
          created_at: string
          created_by: string
          data: string
          descricao: string | null
          hora_fim: string
          hora_inicio: string
          id: string
          local: string | null
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          data: string
          descricao?: string | null
          hora_fim: string
          hora_inicio: string
          id?: string
          local?: string | null
          nome: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          data?: string
          descricao?: string | null
          hora_fim?: string
          hora_inicio?: string
          id?: string
          local?: string | null
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      ponto_atividades_participantes: {
        Row: {
          atividade_id: string
          created_at: string
          forma_pagamento: Database["public"]["Enums"]["ponto_atv_forma_pgto"]
          id: string
          observacoes: string | null
          qtd_horas: number
          usuario_id: string
          valor_hora: number
        }
        ComputedFields: never
        Insert: {
          atividade_id: string
          created_at?: string
          forma_pagamento?: Database["public"]["Enums"]["ponto_atv_forma_pgto"]
          id?: string
          observacoes?: string | null
          qtd_horas: number
          usuario_id: string
          valor_hora?: number
        }
        Update: {
          atividade_id?: string
          created_at?: string
          forma_pagamento?: Database["public"]["Enums"]["ponto_atv_forma_pgto"]
          id?: string
          observacoes?: string | null
          qtd_horas?: number
          usuario_id?: string
          valor_hora?: number
        }
        Relationships: [
          {
            foreignKeyName: "ponto_atividades_participantes_atividade_id_fkey"
            columns: ["atividade_id"]
            isOneToOne: false
            referencedRelation: "ponto_atividades_especiais"
            referencedColumns: ["id"]
          },
        ]
      }
      ponto_banco_horas: {
        Row: {
          auditoria: NonNullable<Json>
          competencia: string | null
          created_at: string
          data: string
          id: string
          minutos: number
          motivo: string
          referencia_jornada_id: string | null
          registrado_por: string
          tipo: Database["public"]["Enums"]["ponto_banco_tipo"]
          updated_at: string
          usuario_id: string
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          auditoria?: NonNullable<Json>
          competencia?: string | null
          created_at?: string
          data?: string
          id?: string
          minutos: number
          motivo: string
          referencia_jornada_id?: string | null
          registrado_por: string
          tipo?: Database["public"]["Enums"]["ponto_banco_tipo"]
          updated_at?: string
          usuario_id: string
          vencimento?: string | null
        }
        Update: {
          auditoria?: NonNullable<Json>
          competencia?: string | null
          created_at?: string
          data?: string
          id?: string
          minutos?: number
          motivo?: string
          referencia_jornada_id?: string | null
          registrado_por?: string
          tipo?: Database["public"]["Enums"]["ponto_banco_tipo"]
          updated_at?: string
          usuario_id?: string
          vencimento?: string | null
        }
        Relationships: []
      }
      ponto_configuracoes: {
        Row: {
          banco_horas_validade_meses: number | null
          carga_diaria_min: number
          created_at: string
          id: string
          intervalo_minimo_min: number
          intervalo_obrigatorio: boolean
          tolerancia_diaria_min: number
          tolerancia_marcacao_min: number
          tolerancia_min: number
          updated_at: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          banco_horas_validade_meses?: number | null
          carga_diaria_min?: number
          created_at?: string
          id?: string
          intervalo_minimo_min?: number
          intervalo_obrigatorio?: boolean
          tolerancia_diaria_min?: number
          tolerancia_marcacao_min?: number
          tolerancia_min?: number
          updated_at?: string
          usuario_id?: string | null
        }
        Update: {
          banco_horas_validade_meses?: number | null
          carga_diaria_min?: number
          created_at?: string
          id?: string
          intervalo_minimo_min?: number
          intervalo_obrigatorio?: boolean
          tolerancia_diaria_min?: number
          tolerancia_marcacao_min?: number
          tolerancia_min?: number
          updated_at?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      ponto_consentimento_geo: {
        Row: {
          aceito: boolean
          aceito_em: string
          created_at: string
          id: string
          ip_aceite: string | null
          texto_termo: string | null
          updated_at: string
          user_agent: string | null
          usuario_id: string
          versao_termo: string
        }
        ComputedFields: never
        Insert: {
          aceito: boolean
          aceito_em?: string
          created_at?: string
          id?: string
          ip_aceite?: string | null
          texto_termo?: string | null
          updated_at?: string
          user_agent?: string | null
          usuario_id: string
          versao_termo?: string
        }
        Update: {
          aceito?: boolean
          aceito_em?: string
          created_at?: string
          id?: string
          ip_aceite?: string | null
          texto_termo?: string | null
          updated_at?: string
          user_agent?: string | null
          usuario_id?: string
          versao_termo?: string
        }
        Relationships: []
      }
      ponto_eventos: {
        Row: {
          created_at: string
          data_hora: string
          dispositivo: string | null
          distancia_m: number | null
          fora_do_raio: boolean
          id: string
          jornada_id: string | null
          latitude: number | null
          local_mais_proximo_id: string | null
          longitude: number | null
          observacao: string | null
          origem: Database["public"]["Enums"]["ponto_origem"]
          tipo: Database["public"]["Enums"]["ponto_evento_tipo"]
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_hora?: string
          dispositivo?: string | null
          distancia_m?: number | null
          fora_do_raio?: boolean
          id?: string
          jornada_id?: string | null
          latitude?: number | null
          local_mais_proximo_id?: string | null
          longitude?: number | null
          observacao?: string | null
          origem?: Database["public"]["Enums"]["ponto_origem"]
          tipo: Database["public"]["Enums"]["ponto_evento_tipo"]
          usuario_id: string
        }
        Update: {
          created_at?: string
          data_hora?: string
          dispositivo?: string | null
          distancia_m?: number | null
          fora_do_raio?: boolean
          id?: string
          jornada_id?: string | null
          latitude?: number | null
          local_mais_proximo_id?: string | null
          longitude?: number | null
          observacao?: string | null
          origem?: Database["public"]["Enums"]["ponto_origem"]
          tipo?: Database["public"]["Enums"]["ponto_evento_tipo"]
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ponto_eventos_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "ponto_jornadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ponto_eventos_local_mais_proximo_id_fkey"
            columns: ["local_mais_proximo_id"]
            isOneToOne: false
            referencedRelation: "ponto_locais_trabalho"
            referencedColumns: ["id"]
          },
        ]
      }
      ponto_fechamentos_mensais: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          ciencia_colaborador_em: string | null
          ciencia_colaborador_ip: string | null
          created_at: string
          dias_feriado: number
          dias_ferias: number
          id: string
          mes: string
          minutos_extras: number
          minutos_faltantes: number
          observacao: string | null
          pendencias_count: number
          status: Database["public"]["Enums"]["ponto_fechamento_status"]
          total_minutos: number
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          ciencia_colaborador_em?: string | null
          ciencia_colaborador_ip?: string | null
          created_at?: string
          dias_feriado?: number
          dias_ferias?: number
          id?: string
          mes: string
          minutos_extras?: number
          minutos_faltantes?: number
          observacao?: string | null
          pendencias_count?: number
          status?: Database["public"]["Enums"]["ponto_fechamento_status"]
          total_minutos?: number
          updated_at?: string
          usuario_id: string
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          ciencia_colaborador_em?: string | null
          ciencia_colaborador_ip?: string | null
          created_at?: string
          dias_feriado?: number
          dias_ferias?: number
          id?: string
          mes?: string
          minutos_extras?: number
          minutos_faltantes?: number
          observacao?: string | null
          pendencias_count?: number
          status?: Database["public"]["Enums"]["ponto_fechamento_status"]
          total_minutos?: number
          updated_at?: string
          usuario_id?: string
        }
        Relationships: []
      }
      ponto_feriados: {
        Row: {
          created_at: string
          created_by: string | null
          data: string
          descricao: string
          id: string
          tipo: Database["public"]["Enums"]["ponto_feriado_tipo"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data: string
          descricao: string
          id?: string
          tipo?: Database["public"]["Enums"]["ponto_feriado_tipo"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data?: string
          descricao?: string
          id?: string
          tipo?: Database["public"]["Enums"]["ponto_feriado_tipo"]
          updated_at?: string
        }
        Relationships: []
      }
      ponto_ferias: {
        Row: {
          created_at: string
          created_by: string | null
          data_fim: string
          data_inicio: string
          id: string
          observacao: string | null
          tipo: Database["public"]["Enums"]["ponto_ferias_tipo"]
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data_fim: string
          data_inicio: string
          id?: string
          observacao?: string | null
          tipo?: Database["public"]["Enums"]["ponto_ferias_tipo"]
          updated_at?: string
          usuario_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data_fim?: string
          data_inicio?: string
          id?: string
          observacao?: string | null
          tipo?: Database["public"]["Enums"]["ponto_ferias_tipo"]
          updated_at?: string
          usuario_id?: string
        }
        Relationships: []
      }
      ponto_horarios_professor: {
        Row: {
          ativo: boolean
          created_at: string
          dia_semana: number
          frequencia_mensal: number | null
          horario_fim: string
          horario_inicio: string
          id: string
          intervalo_min: number
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          dia_semana: number
          frequencia_mensal?: number | null
          horario_fim: string
          horario_inicio: string
          id?: string
          intervalo_min?: number
          updated_at?: string
          usuario_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          dia_semana?: number
          frequencia_mensal?: number | null
          horario_fim?: string
          horario_inicio?: string
          id?: string
          intervalo_min?: number
          updated_at?: string
          usuario_id?: string
        }
        Relationships: []
      }
      ponto_jornadas: {
        Row: {
          created_at: string
          data: string
          divergencia_entrada_min: number | null
          divergencia_intervalo_min: number | null
          divergencia_saida_min: number | null
          divergencia_total_dia: number | null
          entrada: string | null
          fechamento_id: string | null
          id: string
          intervalo_fim: string | null
          intervalo_inicio: string | null
          jornada_partida: boolean
          minutos_considerados: number
          minutos_descontaveis: number
          minutos_extras_validos: number
          minutos_intervalo: number | null
          minutos_tolerados: number
          minutos_trabalhados: number | null
          observacao: string | null
          prev_entrada: string | null
          prev_intervalo_min: number | null
          prev_saida: string | null
          saida: string | null
          status: Database["public"]["Enums"]["ponto_jornada_status"]
          status_ponto: Database["public"]["Enums"]["ponto_status_dia"] | null
          tolerancia_excedida: boolean
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: string
          divergencia_entrada_min?: number | null
          divergencia_intervalo_min?: number | null
          divergencia_saida_min?: number | null
          divergencia_total_dia?: number | null
          entrada?: string | null
          fechamento_id?: string | null
          id?: string
          intervalo_fim?: string | null
          intervalo_inicio?: string | null
          jornada_partida?: boolean
          minutos_considerados?: number
          minutos_descontaveis?: number
          minutos_extras_validos?: number
          minutos_intervalo?: never
          minutos_tolerados?: number
          minutos_trabalhados?: never
          observacao?: string | null
          prev_entrada?: string | null
          prev_intervalo_min?: number | null
          prev_saida?: string | null
          saida?: string | null
          status?: Database["public"]["Enums"]["ponto_jornada_status"]
          status_ponto?: Database["public"]["Enums"]["ponto_status_dia"] | null
          tolerancia_excedida?: boolean
          updated_at?: string
          usuario_id: string
        }
        Update: {
          created_at?: string
          data?: string
          divergencia_entrada_min?: number | null
          divergencia_intervalo_min?: number | null
          divergencia_saida_min?: number | null
          divergencia_total_dia?: number | null
          entrada?: string | null
          fechamento_id?: string | null
          id?: string
          intervalo_fim?: string | null
          intervalo_inicio?: string | null
          jornada_partida?: boolean
          minutos_considerados?: number
          minutos_descontaveis?: number
          minutos_extras_validos?: number
          minutos_intervalo?: never
          minutos_tolerados?: number
          minutos_trabalhados?: never
          observacao?: string | null
          prev_entrada?: string | null
          prev_intervalo_min?: number | null
          prev_saida?: string | null
          saida?: string | null
          status?: Database["public"]["Enums"]["ponto_jornada_status"]
          status_ponto?: Database["public"]["Enums"]["ponto_status_dia"] | null
          tolerancia_excedida?: boolean
          updated_at?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ponto_jornadas_fechamento_fk"
            columns: ["fechamento_id"]
            isOneToOne: false
            referencedRelation: "ponto_fechamentos_mensais"
            referencedColumns: ["id"]
          },
        ]
      }
      ponto_locais_trabalho: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          latitude: number
          longitude: number
          nome: string
          raio_m: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          latitude: number
          longitude: number
          nome: string
          raio_m?: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          latitude?: number
          longitude?: number
          nome?: string
          raio_m?: number
          updated_at?: string
        }
        Relationships: []
      }
      ponto_politica_retencao: {
        Row: {
          base_legal: string
          changelog: string | null
          contato_dpo: string | null
          criado_em: string
          criado_por: string | null
          id: string
          rascunho: boolean
          responsavel_dados: string
          retencao_banco_horas_anos: number
          retencao_eventos_anos: number
          retencao_jornadas_anos: number
          texto_termo: string | null
          titulo: string | null
          versao: string
          vigente: boolean
          vigente_desde: string
        }
        ComputedFields: never
        Insert: {
          base_legal?: string
          changelog?: string | null
          contato_dpo?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          rascunho?: boolean
          responsavel_dados?: string
          retencao_banco_horas_anos?: number
          retencao_eventos_anos?: number
          retencao_jornadas_anos?: number
          texto_termo?: string | null
          titulo?: string | null
          versao?: string
          vigente?: boolean
          vigente_desde?: string
        }
        Update: {
          base_legal?: string
          changelog?: string | null
          contato_dpo?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          rascunho?: boolean
          responsavel_dados?: string
          retencao_banco_horas_anos?: number
          retencao_eventos_anos?: number
          retencao_jornadas_anos?: number
          texto_termo?: string | null
          titulo?: string | null
          versao?: string
          vigente?: boolean
          vigente_desde?: string
        }
        Relationships: []
      }
      ponto_substituicoes: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          created_at: string
          created_by: string
          data: string
          forma_pagamento: Database["public"]["Enums"]["ponto_subs_forma_pgto"]
          hora_fim: string
          hora_inicio: string
          id: string
          motivo: string
          observacoes: string | null
          qtd_horas: number
          status: Database["public"]["Enums"]["ponto_subs_status"]
          substituido_id: string
          substituto_id: string
          updated_at: string
          valor_hora_aplicado: number
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          created_at?: string
          created_by: string
          data: string
          forma_pagamento?: Database["public"]["Enums"]["ponto_subs_forma_pgto"]
          hora_fim: string
          hora_inicio: string
          id?: string
          motivo: string
          observacoes?: string | null
          qtd_horas: number
          status?: Database["public"]["Enums"]["ponto_subs_status"]
          substituido_id: string
          substituto_id: string
          updated_at?: string
          valor_hora_aplicado?: number
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          created_at?: string
          created_by?: string
          data?: string
          forma_pagamento?: Database["public"]["Enums"]["ponto_subs_forma_pgto"]
          hora_fim?: string
          hora_inicio?: string
          id?: string
          motivo?: string
          observacoes?: string | null
          qtd_horas?: number
          status?: Database["public"]["Enums"]["ponto_subs_status"]
          substituido_id?: string
          substituto_id?: string
          updated_at?: string
          valor_hora_aplicado?: number
        }
        Relationships: []
      }
      portal_acessos_app: {
        Row: {
          aluno_id: string
          app_instalado: boolean
          plataforma_app: string | null
          primeiro_acesso_app_em: string | null
          ultimo_acesso_app_em: string | null
          ultimo_acesso_navegador_em: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          app_instalado?: boolean
          plataforma_app?: string | null
          primeiro_acesso_app_em?: string | null
          ultimo_acesso_app_em?: string | null
          ultimo_acesso_navegador_em?: string | null
        }
        Update: {
          aluno_id?: string
          app_instalado?: boolean
          plataforma_app?: string | null
          primeiro_acesso_app_em?: string | null
          ultimo_acesso_app_em?: string | null
          ultimo_acesso_navegador_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "portal_acessos_app_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_acessos_app_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      portal_avaliacao_reservas: {
        Row: {
          agenda_confirmada_id: string | null
          agenda_modelo_id: string
          aluno_id: string
          confirmada_em: string | null
          created_at: string
          data_especifica: string
          expira_em: string
          horario_fim: string
          horario_inicio: string
          id: string
          local: string | null
          profissional_id: string
          status: string
          updated_at: string
          venda_id: string
        }
        ComputedFields: never
        Insert: {
          agenda_confirmada_id?: string | null
          agenda_modelo_id: string
          aluno_id: string
          confirmada_em?: string | null
          created_at?: string
          data_especifica: string
          expira_em: string
          horario_fim: string
          horario_inicio: string
          id?: string
          local?: string | null
          profissional_id: string
          status?: string
          updated_at?: string
          venda_id: string
        }
        Update: {
          agenda_confirmada_id?: string | null
          agenda_modelo_id?: string
          aluno_id?: string
          confirmada_em?: string | null
          created_at?: string
          data_especifica?: string
          expira_em?: string
          horario_fim?: string
          horario_inicio?: string
          id?: string
          local?: string | null
          profissional_id?: string
          status?: string
          updated_at?: string
          venda_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_avaliacao_reservas_agenda_confirmada_id_fkey"
            columns: ["agenda_confirmada_id"]
            isOneToOne: false
            referencedRelation: "agenda_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_avaliacao_reservas_agenda_confirmada_id_fkey"
            columns: ["agenda_confirmada_id"]
            isOneToOne: false
            referencedRelation: "v_servicos_agenda"
            referencedColumns: ["agenda_id"]
          },
          {
            foreignKeyName: "portal_avaliacao_reservas_agenda_modelo_id_fkey"
            columns: ["agenda_modelo_id"]
            isOneToOne: false
            referencedRelation: "agenda_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_avaliacao_reservas_agenda_modelo_id_fkey"
            columns: ["agenda_modelo_id"]
            isOneToOne: false
            referencedRelation: "v_servicos_agenda"
            referencedColumns: ["agenda_id"]
          },
          {
            foreignKeyName: "portal_avaliacao_reservas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_avaliacao_reservas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "portal_avaliacao_reservas_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_cancelamentos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "portal_avaliacao_reservas_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_vendas_resumo"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "portal_avaliacao_reservas_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_avaliacao_reservas_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_servicos"
            referencedColumns: ["venda_id"]
          },
        ]
      }
      portal_fila_espera: {
        Row: {
          agenda_servico_id: string | null
          aluno_id: string
          atividade: string
          created_at: string
          data: string
          horario_fim: string
          horario_inicio: string
          id: string
          profissional_id: string | null
          slot_id: string | null
          status: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agenda_servico_id?: string | null
          aluno_id: string
          atividade: string
          created_at?: string
          data: string
          horario_fim: string
          horario_inicio: string
          id?: string
          profissional_id?: string | null
          slot_id?: string | null
          status?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          agenda_servico_id?: string | null
          aluno_id?: string
          atividade?: string
          created_at?: string
          data?: string
          horario_fim?: string
          horario_inicio?: string
          id?: string
          profissional_id?: string | null
          slot_id?: string | null
          status?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_fila_espera_agenda_servico_id_fkey"
            columns: ["agenda_servico_id"]
            isOneToOne: false
            referencedRelation: "agenda_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_fila_espera_agenda_servico_id_fkey"
            columns: ["agenda_servico_id"]
            isOneToOne: false
            referencedRelation: "v_servicos_agenda"
            referencedColumns: ["agenda_id"]
          },
          {
            foreignKeyName: "portal_fila_espera_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_fila_espera_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "portal_fila_espera_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "treino_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_push_log: {
        Row: {
          aluno_id: string | null
          body: string | null
          enviado_em: string
          erro_detalhe: string | null
          gatilho: string
          id: string
          referencia: string | null
          sucesso: boolean
          title: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          body?: string | null
          enviado_em?: string
          erro_detalhe?: string | null
          gatilho: string
          id?: string
          referencia?: string | null
          sucesso?: boolean
          title: string
          url?: string | null
        }
        Update: {
          aluno_id?: string | null
          body?: string | null
          enviado_em?: string
          erro_detalhe?: string | null
          gatilho?: string
          id?: string
          referencia?: string | null
          sucesso?: boolean
          title?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "portal_push_log_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_push_log_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      portal_push_subscriptions: {
        Row: {
          aluno_id: string
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_used_at: string | null
          p256dh: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_used_at?: string | null
          p256dh: string
          user_agent?: string | null
        }
        Update: {
          aluno_id?: string
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_used_at?: string | null
          p256dh?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "portal_push_subscriptions_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_push_subscriptions_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      portal_sugestoes: {
        Row: {
          aluno_id: string
          categoria: string
          created_at: string
          descricao: string
          id: string
          respondido_em: string | null
          respondido_por: string | null
          resposta: string | null
          status: string
          titulo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          categoria: string
          created_at?: string
          descricao: string
          id?: string
          respondido_em?: string | null
          respondido_por?: string | null
          resposta?: string | null
          status?: string
          titulo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          aluno_id?: string
          categoria?: string
          created_at?: string
          descricao?: string
          id?: string
          respondido_em?: string | null
          respondido_por?: string | null
          resposta?: string | null
          status?: string
          titulo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_sugestoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_sugestoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      produtos_catalogo: {
        Row: {
          ativo: boolean
          categoria: string | null
          created_at: string
          descricao: string | null
          id: string
          imagem_url: string | null
          nome: string
          ordem: number
          permite_encomenda: boolean
          preco_base: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          nome: string
          ordem?: number
          permite_encomenda?: boolean
          preco_base: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          categoria?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          nome?: string
          ordem?: number
          permite_encomenda?: boolean
          preco_base?: number
          updated_at?: string
        }
        Relationships: []
      }
      produtos_imagens: {
        Row: {
          cor: string | null
          created_at: string
          id: string
          imagem_url: string
          legenda: string | null
          ordem: number
          principal: boolean
          produto_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cor?: string | null
          created_at?: string
          id?: string
          imagem_url: string
          legenda?: string | null
          ordem?: number
          principal?: boolean
          produto_id: string
          updated_at?: string
        }
        Update: {
          cor?: string | null
          created_at?: string
          id?: string
          imagem_url?: string
          legenda?: string | null
          ordem?: number
          principal?: boolean
          produto_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produtos_imagens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos_variantes: {
        Row: {
          ativo: boolean
          cor: string | null
          cor_hex: string | null
          created_at: string
          estoque_atual: number
          id: string
          imagem_url: string | null
          preco: number | null
          produto_id: string
          sku: string | null
          tamanho: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cor?: string | null
          cor_hex?: string | null
          created_at?: string
          estoque_atual?: number
          id?: string
          imagem_url?: string | null
          preco?: number | null
          produto_id: string
          sku?: string | null
          tamanho?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cor?: string | null
          cor_hex?: string | null
          created_at?: string
          estoque_atual?: number
          id?: string
          imagem_url?: string | null
          preco?: number | null
          produto_id?: string
          sku?: string | null
          tamanho?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produtos_variantes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ativo: boolean
          avatar_url: string | null
          cpf_encrypted: string | null
          cpf_hash: string | null
          cpf_ultimos3: string | null
          created_at: string
          desativado_em: string | null
          desativado_por: string | null
          full_name: string
          id: string
          phone: string | null
          pis_pasep: string | null
          specialty: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          avatar_url?: string | null
          cpf_encrypted?: string | null
          cpf_hash?: string | null
          cpf_ultimos3?: string | null
          created_at?: string
          desativado_em?: string | null
          desativado_por?: string | null
          full_name: string
          id?: string
          phone?: string | null
          pis_pasep?: string | null
          specialty?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ativo?: boolean
          avatar_url?: string | null
          cpf_encrypted?: string | null
          cpf_hash?: string | null
          cpf_ultimos3?: string | null
          created_at?: string
          desativado_em?: string | null
          desativado_por?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          pis_pasep?: string | null
          specialty?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      promo10_interesses: {
        Row: {
          aluno_id: string
          atualizado_em: string | null
          atualizado_por: string | null
          codigo_pedido: string
          created_at: string
          detalhes: NonNullable<Json>
          id: string
          observacao: string | null
          oferta: string
          segmento: string
          status: string
          valor_promocional: number
          valor_sem_desconto: number | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          atualizado_em?: string | null
          atualizado_por?: string | null
          codigo_pedido?: string
          created_at?: string
          detalhes?: NonNullable<Json>
          id?: string
          observacao?: string | null
          oferta: string
          segmento: string
          status?: string
          valor_promocional: number
          valor_sem_desconto?: number | null
        }
        Update: {
          aluno_id?: string
          atualizado_em?: string | null
          atualizado_por?: string | null
          codigo_pedido?: string
          created_at?: string
          detalhes?: NonNullable<Json>
          id?: string
          observacao?: string | null
          oferta?: string
          segmento?: string
          status?: string
          valor_promocional?: number
          valor_sem_desconto?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "promo10_interesses_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo10_interesses_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      promo10_sessoes: {
        Row: {
          aluno_id: string
          criada_em: string
          expira_em: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          criada_em?: string
          expira_em: string
          token_hash: string
        }
        Update: {
          aluno_id?: string
          criada_em?: string
          expira_em?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "promo10_sessoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo10_sessoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      promo10_verificacoes: {
        Row: {
          aluno_id: string
          codigo_hash: string
          created_at: string
          email: string
          enviado_em: string
          expira_em: string
          id: string
          tentativas: number
          validado_em: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          codigo_hash: string
          created_at?: string
          email: string
          enviado_em?: string
          expira_em: string
          id?: string
          tentativas?: number
          validado_em?: string | null
        }
        Update: {
          aluno_id?: string
          codigo_hash?: string
          created_at?: string
          email?: string
          enviado_em?: string
          expira_em?: string
          id?: string
          tentativas?: number
          validado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "promo10_verificacoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo10_verificacoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      promocoes: {
        Row: {
          ativo: boolean
          codigo: string | null
          created_at: string
          id: string
          tipo: string
          updated_at: string
          uso_atual: number
          uso_maximo: number | null
          valido_ate: string | null
          valido_de: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo?: string | null
          created_at?: string
          id?: string
          tipo: string
          updated_at?: string
          uso_atual?: number
          uso_maximo?: number | null
          valido_ate?: string | null
          valido_de?: string | null
          valor: number
        }
        Update: {
          ativo?: boolean
          codigo?: string | null
          created_at?: string
          id?: string
          tipo?: string
          updated_at?: string
          uso_atual?: number
          uso_maximo?: number | null
          valido_ate?: string | null
          valido_de?: string | null
          valor?: number
        }
        Relationships: []
      }
      propostas_2027_aceites: {
        Row: {
          aceito_em: string
          anexo: Json | null
          anexo_assinatura: string | null
          anexo_versao: string | null
          conteudo_html: string
          created_at: string
          hash_texto: string
          id: string
          invalidado_em: string | null
          ip: string | null
          motivo_invalidacao: string | null
          origem: string
          proposta_id: string
          regulamento_versao: number
          template_id: string
          template_versao: number
          user_agent: string | null
          valor_total_centavos: number
          variaveis: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          aceito_em?: string
          anexo?: Json | null
          anexo_assinatura?: string | null
          anexo_versao?: string | null
          conteudo_html: string
          created_at?: string
          hash_texto: string
          id?: string
          invalidado_em?: string | null
          ip?: string | null
          motivo_invalidacao?: string | null
          origem?: string
          proposta_id: string
          regulamento_versao: number
          template_id: string
          template_versao: number
          user_agent?: string | null
          valor_total_centavos: number
          variaveis?: NonNullable<Json>
        }
        Update: {
          aceito_em?: string
          anexo?: Json | null
          anexo_assinatura?: string | null
          anexo_versao?: string | null
          conteudo_html?: string
          created_at?: string
          hash_texto?: string
          id?: string
          invalidado_em?: string | null
          ip?: string | null
          motivo_invalidacao?: string | null
          origem?: string
          proposta_id?: string
          regulamento_versao?: number
          template_id?: string
          template_versao?: number
          user_agent?: string | null
          valor_total_centavos?: number
          variaveis?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "propostas_2027_aceites_proposta_id_fkey"
            columns: ["proposta_id"]
            isOneToOne: false
            referencedRelation: "propostas_planos_2027"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propostas_2027_aceites_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "contrato_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      propostas_planos_2027: {
        Row: {
          aceite_id: string | null
          aluno_ativado_id: string | null
          aluno_id: string | null
          aluno_suspeito_id: string | null
          assinatura_cancelada_em: string | null
          assinatura_cancelada_por: string | null
          ativacao_erro: string | null
          ativacao_erro_em: string | null
          ativacao_vinculo: string | null
          ativada_em: string | null
          chave_sessao_hash: string | null
          configuracao: NonNullable<Json>
          consentimento_contato_em: string | null
          contratante: Json | null
          contrato_id: string | null
          corrida: boolean
          corrida_valor_mensal: number | null
          cpf_cifrado: string | null
          cpf_hash: string | null
          cpf_ultimos3: string | null
          created_at: string
          criado_por: string | null
          email: string
          email_confirmacao_enviado_em: string | null
          email_confirmacao_erro: string | null
          email_confirmacao_reservado_em: string | null
          etapa_atualizada_em: string | null
          etapa_checkout: string | null
          expira_em: string | null
          familia: string
          forma_plano: string
          forma_servicos: string | null
          frequencia: string
          id: string
          lead_erro: string | null
          nome: string
          notificacao_ativacao_id: string | null
          notificacao_cartao_combinar_id: string | null
          notificacao_cartao_divergente_id: string | null
          notificacao_cartao_recusado_id: string | null
          notificacao_pagamento_id: string | null
          notificacao_pix_aut_id: string | null
          origem: string
          pagamento_nsu: string | null
          pagamento_parcelas: number | null
          pagamento_ref: string | null
          pagamento_tid_mascarado: string | null
          pagamento_tipo: string | null
          pago_em: string | null
          parcelas_plano: number
          parcelas_servicos: number | null
          pix_aut_atualizado_em: string | null
          pix_aut_codigos: number
          pix_aut_estado: string | null
          pix_automatico: boolean
          plano_codigo: string
          previa: boolean
          revisao: Json | null
          servicos_codigos: string[]
          status: string
          status_real: string | null
          teste_admin: boolean
          tipo_identificacao: string
          updated_at: string
          valor_total_centavos: number
          venda_id: string | null
          verificacao_id: string | null
          verificacao_vinculo: string
          vinculo_por_telefone: boolean
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          aceite_id?: string | null
          aluno_ativado_id?: string | null
          aluno_id?: string | null
          aluno_suspeito_id?: string | null
          assinatura_cancelada_em?: string | null
          assinatura_cancelada_por?: string | null
          ativacao_erro?: string | null
          ativacao_erro_em?: string | null
          ativacao_vinculo?: string | null
          ativada_em?: string | null
          chave_sessao_hash?: string | null
          configuracao?: NonNullable<Json>
          consentimento_contato_em?: string | null
          contratante?: Json | null
          contrato_id?: string | null
          corrida?: boolean
          corrida_valor_mensal?: number | null
          cpf_cifrado?: string | null
          cpf_hash?: string | null
          cpf_ultimos3?: string | null
          created_at?: string
          criado_por?: string | null
          email: string
          email_confirmacao_enviado_em?: string | null
          email_confirmacao_erro?: string | null
          email_confirmacao_reservado_em?: string | null
          etapa_atualizada_em?: string | null
          etapa_checkout?: string | null
          expira_em?: string | null
          familia: string
          forma_plano: string
          forma_servicos?: string | null
          frequencia: string
          id?: string
          lead_erro?: string | null
          nome: string
          notificacao_ativacao_id?: string | null
          notificacao_cartao_combinar_id?: string | null
          notificacao_cartao_divergente_id?: string | null
          notificacao_cartao_recusado_id?: string | null
          notificacao_pagamento_id?: string | null
          notificacao_pix_aut_id?: string | null
          origem?: string
          pagamento_nsu?: string | null
          pagamento_parcelas?: number | null
          pagamento_ref?: string | null
          pagamento_tid_mascarado?: string | null
          pagamento_tipo?: string | null
          pago_em?: string | null
          parcelas_plano?: number
          parcelas_servicos?: number | null
          pix_aut_atualizado_em?: string | null
          pix_aut_codigos?: number
          pix_aut_estado?: string | null
          pix_automatico?: boolean
          plano_codigo: string
          previa?: boolean
          revisao?: Json | null
          servicos_codigos?: string[]
          status?: string
          status_real?: string | null
          teste_admin?: boolean
          tipo_identificacao?: string
          updated_at?: string
          valor_total_centavos: number
          venda_id?: string | null
          verificacao_id?: string | null
          verificacao_vinculo?: string
          vinculo_por_telefone?: boolean
          whatsapp: string
        }
        Update: {
          aceite_id?: string | null
          aluno_ativado_id?: string | null
          aluno_id?: string | null
          aluno_suspeito_id?: string | null
          assinatura_cancelada_em?: string | null
          assinatura_cancelada_por?: string | null
          ativacao_erro?: string | null
          ativacao_erro_em?: string | null
          ativacao_vinculo?: string | null
          ativada_em?: string | null
          chave_sessao_hash?: string | null
          configuracao?: NonNullable<Json>
          consentimento_contato_em?: string | null
          contratante?: Json | null
          contrato_id?: string | null
          corrida?: boolean
          corrida_valor_mensal?: number | null
          cpf_cifrado?: string | null
          cpf_hash?: string | null
          cpf_ultimos3?: string | null
          created_at?: string
          criado_por?: string | null
          email?: string
          email_confirmacao_enviado_em?: string | null
          email_confirmacao_erro?: string | null
          email_confirmacao_reservado_em?: string | null
          etapa_atualizada_em?: string | null
          etapa_checkout?: string | null
          expira_em?: string | null
          familia?: string
          forma_plano?: string
          forma_servicos?: string | null
          frequencia?: string
          id?: string
          lead_erro?: string | null
          nome?: string
          notificacao_ativacao_id?: string | null
          notificacao_cartao_combinar_id?: string | null
          notificacao_cartao_divergente_id?: string | null
          notificacao_cartao_recusado_id?: string | null
          notificacao_pagamento_id?: string | null
          notificacao_pix_aut_id?: string | null
          origem?: string
          pagamento_nsu?: string | null
          pagamento_parcelas?: number | null
          pagamento_ref?: string | null
          pagamento_tid_mascarado?: string | null
          pagamento_tipo?: string | null
          pago_em?: string | null
          parcelas_plano?: number
          parcelas_servicos?: number | null
          pix_aut_atualizado_em?: string | null
          pix_aut_codigos?: number
          pix_aut_estado?: string | null
          pix_automatico?: boolean
          plano_codigo?: string
          previa?: boolean
          revisao?: Json | null
          servicos_codigos?: string[]
          status?: string
          status_real?: string | null
          teste_admin?: boolean
          tipo_identificacao?: string
          updated_at?: string
          valor_total_centavos?: number
          venda_id?: string | null
          verificacao_id?: string | null
          verificacao_vinculo?: string
          vinculo_por_telefone?: boolean
          whatsapp?: string
        }
        Relationships: []
      }
      prospect_anamnese: {
        Row: {
          aluno_id: string
          atividade_fisica: string | null
          created_at: string
          id: string
          limitacoes: string | null
          objetivo_treinamento: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          atividade_fisica?: string | null
          created_at?: string
          id?: string
          limitacoes?: string | null
          objetivo_treinamento?: string | null
          updated_at?: string
        }
        Update: {
          aluno_id?: string
          atividade_fisica?: string | null
          created_at?: string
          id?: string
          limitacoes?: string | null
          objetivo_treinamento?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      prospect_nao_conversao_motivos: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          id: string
          nome: string
          ordem: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          nome: string
          ordem?: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          nome?: string
          ordem?: number
          updated_at?: string
        }
        Relationships: []
      }
      rate_limit_cobrancas: {
        Row: {
          aluno_id: string
          contagem: number
          janela_min: number
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          contagem?: number
          janela_min: number
        }
        Update: {
          aluno_id?: string
          contagem?: number
          janela_min?: number
        }
        Relationships: [
          {
            foreignKeyName: "rate_limit_cobrancas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rate_limit_cobrancas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      rate_limit_corrida_cpf: {
        Row: {
          contagem: number
          ip_address: string
          janela_min: number
        }
        ComputedFields: never
        Insert: {
          contagem?: number
          ip_address: string
          janela_min: number
        }
        Update: {
          contagem?: number
          ip_address?: string
          janela_min?: number
        }
        Relationships: []
      }
      rate_limit_corrida_inscricao: {
        Row: {
          contagem: number
          ip_address: string
          janela_min: number
        }
        ComputedFields: never
        Insert: {
          contagem?: number
          ip_address: string
          janela_min: number
        }
        Update: {
          contagem?: number
          ip_address?: string
          janela_min?: number
        }
        Relationships: []
      }
      rate_limit_corrida_publico: {
        Row: {
          contagem: number
          endpoint: string
          ip_address: string
          janela_min: number
        }
        ComputedFields: never
        Insert: {
          contagem?: number
          endpoint: string
          ip_address: string
          janela_min: number
        }
        Update: {
          contagem?: number
          endpoint?: string
          ip_address?: string
          janela_min?: number
        }
        Relationships: []
      }
      rate_limit_fotos_publico: {
        Row: {
          acao: string
          concluido: boolean
          criado_em: string
          id: number
          ip_hash: string
          ref: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          concluido?: boolean
          criado_em?: string
          id?: number
          ip_hash: string
          ref?: string | null
        }
        Update: {
          acao?: string
          concluido?: boolean
          criado_em?: string
          id?: number
          ip_hash?: string
          ref?: string | null
        }
        Relationships: []
      }
      rate_limit_loja_publico: {
        Row: {
          contagem: number
          endpoint: string
          ip_address: string
          janela_min: number
        }
        ComputedFields: never
        Insert: {
          contagem?: number
          endpoint: string
          ip_address: string
          janela_min: number
        }
        Update: {
          contagem?: number
          endpoint?: string
          ip_address?: string
          janela_min?: number
        }
        Relationships: []
      }
      rate_limit_parceiro_login: {
        Row: {
          bloqueado_ate: string | null
          contagem: number
          created_at: string
          email_login: string
          id: string
          janela_min: number
        }
        ComputedFields: never
        Insert: {
          bloqueado_ate?: string | null
          contagem?: number
          created_at?: string
          email_login: string
          id?: string
          janela_min: number
        }
        Update: {
          bloqueado_ate?: string | null
          contagem?: number
          created_at?: string
          email_login?: string
          id?: string
          janela_min?: number
        }
        Relationships: []
      }
      rate_limit_propostas_planos: {
        Row: {
          chave: string
          contagem: number
          janela: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          contagem?: number
          janela: string
        }
        Update: {
          chave?: string
          contagem?: number
          janela?: string
        }
        Relationships: []
      }
      receitas: {
        Row: {
          categoria_id: string | null
          conciliado: boolean
          conta_bancaria: string | null
          created_at: string
          created_by: string | null
          data_competencia: string
          data_recebimento: string | null
          descricao: string
          forma_recebimento: string | null
          id: string
          observacao: string | null
          origem: string
          origem_id: string | null
          origem_tabela: string | null
          recorrente: boolean
          status: string
          updated_at: string
          updated_by: string | null
          valor: number
          valor_recebido: number | null
        }
        ComputedFields: never
        Insert: {
          categoria_id?: string | null
          conciliado?: boolean
          conta_bancaria?: string | null
          created_at?: string
          created_by?: string | null
          data_competencia: string
          data_recebimento?: string | null
          descricao: string
          forma_recebimento?: string | null
          id?: string
          observacao?: string | null
          origem?: string
          origem_id?: string | null
          origem_tabela?: string | null
          recorrente?: boolean
          status?: string
          updated_at?: string
          updated_by?: string | null
          valor: number
          valor_recebido?: number | null
        }
        Update: {
          categoria_id?: string | null
          conciliado?: boolean
          conta_bancaria?: string | null
          created_at?: string
          created_by?: string | null
          data_competencia?: string
          data_recebimento?: string | null
          descricao?: string
          forma_recebimento?: string | null
          id?: string
          observacao?: string | null
          origem?: string
          origem_id?: string | null
          origem_tabela?: string | null
          recorrente?: boolean
          status?: string
          updated_at?: string
          updated_by?: string | null
          valor?: number
          valor_recebido?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "receitas_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "receitas_categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      receitas_categorias: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          tipo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      recovery_mensal_ciclos: {
        Row: {
          aluno_id: string
          carga_inicial: boolean
          competencia: string
          credito_id: string | null
          criado_em: string
          plano_id: string
          quantidade: number
          validade: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          carga_inicial?: boolean
          competencia: string
          credito_id?: string | null
          criado_em?: string
          plano_id: string
          quantidade: number
          validade: string
        }
        Update: {
          aluno_id?: string
          carga_inicial?: boolean
          competencia?: string
          credito_id?: string | null
          criado_em?: string
          plano_id?: string
          quantidade?: number
          validade?: string
        }
        Relationships: []
      }
      rede_tokenizacoes: {
        Row: {
          aluno_id: string | null
          bin: string | null
          brand_name: string | null
          brand_tid: string | null
          cardholder_name: string | null
          cartao_salvo_id: string | null
          created_at: string
          id: string
          last4: string | null
          link_cartao_id: string | null
          origem: string
          proposta_id: string | null
          raw_response: Json | null
          status: string
          token_code: string | null
          token_expiration: string | null
          tokenization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          bin?: string | null
          brand_name?: string | null
          brand_tid?: string | null
          cardholder_name?: string | null
          cartao_salvo_id?: string | null
          created_at?: string
          id?: string
          last4?: string | null
          link_cartao_id?: string | null
          origem?: string
          proposta_id?: string | null
          raw_response?: Json | null
          status?: string
          token_code?: string | null
          token_expiration?: string | null
          tokenization_id: string
          updated_at?: string
        }
        Update: {
          aluno_id?: string | null
          bin?: string | null
          brand_name?: string | null
          brand_tid?: string | null
          cardholder_name?: string | null
          cartao_salvo_id?: string | null
          created_at?: string
          id?: string
          last4?: string | null
          link_cartao_id?: string | null
          origem?: string
          proposta_id?: string | null
          raw_response?: Json | null
          status?: string
          token_code?: string | null
          token_expiration?: string | null
          tokenization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rede_tokenizacoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rede_tokenizacoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "rede_tokenizacoes_cartao_salvo_id_fkey"
            columns: ["cartao_salvo_id"]
            isOneToOne: false
            referencedRelation: "cartoes_salvos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rede_tokenizacoes_link_cartao_id_fkey"
            columns: ["link_cartao_id"]
            isOneToOne: false
            referencedRelation: "links_cartao"
            referencedColumns: ["id"]
          },
        ]
      }
      regras_categorizacao_fatura: {
        Row: {
          ativo: boolean
          categoria_id: string
          created_at: string
          descricao: string | null
          id: string
          padrao: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria_id: string
          created_at?: string
          descricao?: string | null
          id?: string
          padrao: string
        }
        Update: {
          ativo?: boolean
          categoria_id?: string
          created_at?: string
          descricao?: string | null
          id?: string
          padrao?: string
        }
        Relationships: [
          {
            foreignKeyName: "regras_categorizacao_fatura_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "despesas_categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      regras_elegibilidade: {
        Row: {
          ativo: boolean
          beneficio_id: string
          created_at: string
          id: string
          tipo_regra: Database["public"]["Enums"]["regra_elegibilidade_tipo"]
          updated_at: string
          valor_regra: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          beneficio_id: string
          created_at?: string
          id?: string
          tipo_regra: Database["public"]["Enums"]["regra_elegibilidade_tipo"]
          updated_at?: string
          valor_regra: string
        }
        Update: {
          ativo?: boolean
          beneficio_id?: string
          created_at?: string
          id?: string
          tipo_regra?: Database["public"]["Enums"]["regra_elegibilidade_tipo"]
          updated_at?: string
          valor_regra?: string
        }
        Relationships: [
          {
            foreignKeyName: "regras_elegibilidade_beneficio_id_fkey"
            columns: ["beneficio_id"]
            isOneToOne: false
            referencedRelation: "beneficios"
            referencedColumns: ["id"]
          },
        ]
      }
      regulamento_interno_versoes: {
        Row: {
          ativo: boolean
          conteudo: string
          created_at: string
          criado_por: string | null
          id: string
          updated_at: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          conteudo: string
          created_at?: string
          criado_por?: string | null
          id?: string
          updated_at?: string
          versao?: number
        }
        Update: {
          ativo?: boolean
          conteudo?: string
          created_at?: string
          criado_por?: string | null
          id?: string
          updated_at?: string
          versao?: number
        }
        Relationships: []
      }
      relatorios_alertas_config: {
        Row: {
          ativo: boolean
          descricao: string | null
          id: string
          nome: string
          slug: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          descricao?: string | null
          id?: string
          nome: string
          slug: string
          updated_at?: string
          valor?: number
        }
        Update: {
          ativo?: boolean
          descricao?: string | null
          id?: string
          nome?: string
          slug?: string
          updated_at?: string
          valor?: number
        }
        Relationships: []
      }
      relatorios_insights: {
        Row: {
          descricao: string | null
          gerado_em: string
          id: string
          payload: NonNullable<Json>
          periodo_fim: string | null
          periodo_inicio: string | null
          severidade: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          descricao?: string | null
          gerado_em?: string
          id?: string
          payload?: NonNullable<Json>
          periodo_fim?: string | null
          periodo_inicio?: string | null
          severidade?: string
          titulo: string
        }
        Update: {
          descricao?: string | null
          gerado_em?: string
          id?: string
          payload?: NonNullable<Json>
          periodo_fim?: string | null
          periodo_inicio?: string | null
          severidade?: string
          titulo?: string
        }
        Relationships: []
      }
      rostos_foto: {
        Row: {
          face_id_rekognition: string
          foto_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          face_id_rekognition: string
          foto_id: string
          id?: string
        }
        Update: {
          face_id_rekognition?: string
          foto_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rostos_foto_foto_id_fkey"
            columns: ["foto_id"]
            isOneToOne: false
            referencedRelation: "fotos_evento"
            referencedColumns: ["id"]
          },
        ]
      }
      servicos_catalogo: {
        Row: {
          atividade: string
          ativo: boolean
          codigo: string | null
          composicao: Json | null
          created_at: string
          custo_repasse_unitario: Json | null
          gera_pendencia_comissao: boolean
          id: string
          liberar_apos_pagamento: boolean
          nome: string
          quantidade_sessoes: number
          sobrevive_cancelamento: boolean
          updated_at: string
          validade_meses: number | null
          valor: number
          vendavel_ate: string | null
          vendavel_desde: string | null
          versao: number | null
        }
        ComputedFields: never
        Insert: {
          atividade: string
          ativo?: boolean
          codigo?: string | null
          composicao?: Json | null
          created_at?: string
          custo_repasse_unitario?: Json | null
          gera_pendencia_comissao?: boolean
          id?: string
          liberar_apos_pagamento?: boolean
          nome: string
          quantidade_sessoes?: number
          sobrevive_cancelamento?: boolean
          updated_at?: string
          validade_meses?: number | null
          valor?: number
          vendavel_ate?: string | null
          vendavel_desde?: string | null
          versao?: number | null
        }
        Update: {
          atividade?: string
          ativo?: boolean
          codigo?: string | null
          composicao?: Json | null
          created_at?: string
          custo_repasse_unitario?: Json | null
          gera_pendencia_comissao?: boolean
          id?: string
          liberar_apos_pagamento?: boolean
          nome?: string
          quantidade_sessoes?: number
          sobrevive_cancelamento?: boolean
          updated_at?: string
          validade_meses?: number | null
          valor?: number
          vendavel_ate?: string | null
          vendavel_desde?: string | null
          versao?: number | null
        }
        Relationships: []
      }
      sistema_config: {
        Row: {
          chave: string
          descricao: string | null
          updated_at: string
          updated_by: string | null
          valor: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          chave: string
          descricao?: string | null
          updated_at?: string
          updated_by?: string | null
          valor: NonNullable<Json>
        }
        Update: {
          chave?: string
          descricao?: string | null
          updated_at?: string
          updated_by?: string | null
          valor?: NonNullable<Json>
        }
        Relationships: []
      }
      site_fotos_ajuste: {
        Row: {
          arquivo_height: number | null
          arquivo_path: string | null
          arquivo_width: number | null
          chave: string
          desk_x: number
          desk_y: number
          desk_zoom: number
          mob_x: number
          mob_y: number
          mob_zoom: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo_height?: number | null
          arquivo_path?: string | null
          arquivo_width?: number | null
          chave: string
          desk_x?: number
          desk_y?: number
          desk_zoom?: number
          mob_x?: number
          mob_y?: number
          mob_zoom?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          arquivo_height?: number | null
          arquivo_path?: string | null
          arquivo_width?: number | null
          chave?: string
          desk_x?: number
          desk_y?: number
          desk_zoom?: number
          mob_x?: number
          mob_y?: number
          mob_zoom?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      student_workout_progress: {
        Row: {
          aluno_id: string
          concluido_em: string
          data: string
          id: string
          treino_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          concluido_em?: string
          data?: string
          id?: string
          treino_id: string
        }
        Update: {
          aluno_id?: string
          concluido_em?: string
          data?: string
          id?: string
          treino_id?: string
        }
        Relationships: []
      }
      suporte_conversas: {
        Row: {
          atualizada_em: string
          criada_em: string
          encerrada_em: string | null
          id: string
          status: string
          titulo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atualizada_em?: string
          criada_em?: string
          encerrada_em?: string | null
          id?: string
          status?: string
          titulo: string
          usuario_id: string
        }
        Update: {
          atualizada_em?: string
          criada_em?: string
          encerrada_em?: string | null
          id?: string
          status?: string
          titulo?: string
          usuario_id?: string
        }
        Relationships: []
      }
      suporte_mensagens: {
        Row: {
          autor: string
          conteudo: string
          conversa_id: string
          criada_em: string
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          autor: string
          conteudo: string
          conversa_id: string
          criada_em?: string
          id?: string
          usuario_id: string
        }
        Update: {
          autor?: string
          conteudo?: string
          conversa_id?: string
          criada_em?: string
          id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suporte_mensagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "suporte_conversas"
            referencedColumns: ["id"]
          },
        ]
      }
      system_logs: {
        Row: {
          acao: string
          created_at: string
          id: string
          mensagem: string | null
          modulo: string
          payload: Json | null
          stacktrace: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          id?: string
          mensagem?: string | null
          modulo: string
          payload?: Json | null
          stacktrace?: string | null
          user_id?: string | null
        }
        Update: {
          acao?: string
          created_at?: string
          id?: string
          mensagem?: string | null
          modulo?: string
          payload?: Json | null
          stacktrace?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      tarefa_notificacoes_log: {
        Row: {
          enviado_em: string
          evento: string
          id: string
          tarefa_id: string
        }
        ComputedFields: never
        Insert: {
          enviado_em?: string
          evento: string
          id?: string
          tarefa_id: string
        }
        Update: {
          enviado_em?: string
          evento?: string
          id?: string
          tarefa_id?: string
        }
        Relationships: []
      }
      tarefas: {
        Row: {
          aluno_id: string | null
          automatica: boolean
          created_at: string
          criado_por_id: string
          data_limite: string | null
          descricao: string | null
          hora_limite: string | null
          id: string
          origem: string
          prioridade: string
          responsavel_id: string
          status: string
          tipo_atividade: string
          tipo_auto: string | null
          titulo: string
          treino_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          automatica?: boolean
          created_at?: string
          criado_por_id: string
          data_limite?: string | null
          descricao?: string | null
          hora_limite?: string | null
          id?: string
          origem?: string
          prioridade?: string
          responsavel_id: string
          status?: string
          tipo_atividade?: string
          tipo_auto?: string | null
          titulo: string
          treino_id?: string | null
          updated_at?: string
        }
        Update: {
          aluno_id?: string | null
          automatica?: boolean
          created_at?: string
          criado_por_id?: string
          data_limite?: string | null
          descricao?: string | null
          hora_limite?: string | null
          id?: string
          origem?: string
          prioridade?: string
          responsavel_id?: string
          status?: string
          tipo_atividade?: string
          tipo_auto?: string | null
          titulo?: string
          treino_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "tarefas_treino_id_fkey"
            columns: ["treino_id"]
            isOneToOne: false
            referencedRelation: "treinos"
            referencedColumns: ["id"]
          },
        ]
      }
      treino_agendamentos: {
        Row: {
          agenda_servico_id: string | null
          aluno_id: string
          cancelado_em: string | null
          cancelado_por: string | null
          checkin_em: string | null
          checkin_origem: string | null
          ciclo_id: string | null
          created_at: string
          created_by: string | null
          credito_debitado: boolean
          credito_estornado: boolean
          data: string
          horario_fim: string
          horario_inicio: string
          id: string
          observacoes: string | null
          slot_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agenda_servico_id?: string | null
          aluno_id: string
          cancelado_em?: string | null
          cancelado_por?: string | null
          checkin_em?: string | null
          checkin_origem?: string | null
          ciclo_id?: string | null
          created_at?: string
          created_by?: string | null
          credito_debitado?: boolean
          credito_estornado?: boolean
          data: string
          horario_fim: string
          horario_inicio: string
          id?: string
          observacoes?: string | null
          slot_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          agenda_servico_id?: string | null
          aluno_id?: string
          cancelado_em?: string | null
          cancelado_por?: string | null
          checkin_em?: string | null
          checkin_origem?: string | null
          ciclo_id?: string | null
          created_at?: string
          created_by?: string | null
          credito_debitado?: boolean
          credito_estornado?: boolean
          data?: string
          horario_fim?: string
          horario_inicio?: string
          id?: string
          observacoes?: string | null
          slot_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "treino_agendamentos_agenda_servico_id_fkey"
            columns: ["agenda_servico_id"]
            isOneToOne: false
            referencedRelation: "agenda_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treino_agendamentos_agenda_servico_id_fkey"
            columns: ["agenda_servico_id"]
            isOneToOne: false
            referencedRelation: "v_servicos_agenda"
            referencedColumns: ["agenda_id"]
          },
          {
            foreignKeyName: "treino_agendamentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treino_agendamentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "treino_agendamentos_ciclo_id_fkey"
            columns: ["ciclo_id"]
            isOneToOne: false
            referencedRelation: "ciclos_credito"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treino_agendamentos_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "treino_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      treino_cargas: {
        Row: {
          aluno_id: string
          exercicio_nome: string
          id: string
          kg: string | null
          sessao_id: string | null
          treino_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          exercicio_nome: string
          id?: string
          kg?: string | null
          sessao_id?: string | null
          treino_id: string
          updated_at?: string
        }
        Update: {
          aluno_id?: string
          exercicio_nome?: string
          id?: string
          kg?: string | null
          sessao_id?: string | null
          treino_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "treino_cargas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treino_cargas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "treino_cargas_sessao_id_fkey"
            columns: ["sessao_id"]
            isOneToOne: false
            referencedRelation: "treino_sessoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treino_cargas_treino_id_fkey"
            columns: ["treino_id"]
            isOneToOne: false
            referencedRelation: "treinos"
            referencedColumns: ["id"]
          },
        ]
      }
      treino_horarios_fixos: {
        Row: {
          aluno_id: string
          ativo: boolean
          created_at: string
          created_by: string | null
          criado_por: string
          dia_semana: number
          horario_fim: string
          horario_inicio: string
          id: string
          pausado_ate: string | null
          slot_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          criado_por?: string
          dia_semana: number
          horario_fim: string
          horario_inicio: string
          id?: string
          pausado_ate?: string | null
          slot_id: string
          updated_at?: string
        }
        Update: {
          aluno_id?: string
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          criado_por?: string
          dia_semana?: number
          horario_fim?: string
          horario_inicio?: string
          id?: string
          pausado_ate?: string | null
          slot_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "treino_horarios_fixos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treino_horarios_fixos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "treino_horarios_fixos_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "treino_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      treino_sessoes: {
        Row: {
          agendamento_id: string | null
          aluno_id: string
          concluido_em: string | null
          created_at: string
          data: string
          foi_troca: boolean
          id: string
          observacoes: string | null
          treino_id: string
          updated_at: string
          variacao: string
          variacao_original: string | null
        }
        ComputedFields: never
        Insert: {
          agendamento_id?: string | null
          aluno_id: string
          concluido_em?: string | null
          created_at?: string
          data?: string
          foi_troca?: boolean
          id?: string
          observacoes?: string | null
          treino_id: string
          updated_at?: string
          variacao: string
          variacao_original?: string | null
        }
        Update: {
          agendamento_id?: string | null
          aluno_id?: string
          concluido_em?: string | null
          created_at?: string
          data?: string
          foi_troca?: boolean
          id?: string
          observacoes?: string | null
          treino_id?: string
          updated_at?: string
          variacao?: string
          variacao_original?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "treino_sessoes_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: false
            referencedRelation: "treino_agendamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treino_sessoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treino_sessoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "treino_sessoes_treino_id_fkey"
            columns: ["treino_id"]
            isOneToOne: false
            referencedRelation: "treinos"
            referencedColumns: ["id"]
          },
        ]
      }
      treino_slot_excecoes: {
        Row: {
          cancelado: boolean
          capacidade_maxima: number
          created_at: string
          created_by: string | null
          data: string
          horario_fim: string
          horario_inicio: string
          id: string
          instrutor_id: string | null
          modalidade: string
          observacoes: string | null
          slot_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelado?: boolean
          capacidade_maxima: number
          created_at?: string
          created_by?: string | null
          data: string
          horario_fim: string
          horario_inicio: string
          id?: string
          instrutor_id?: string | null
          modalidade?: string
          observacoes?: string | null
          slot_id: string
          updated_at?: string
        }
        Update: {
          cancelado?: boolean
          capacidade_maxima?: number
          created_at?: string
          created_by?: string | null
          data?: string
          horario_fim?: string
          horario_inicio?: string
          id?: string
          instrutor_id?: string | null
          modalidade?: string
          observacoes?: string | null
          slot_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "treino_slot_excecoes_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "treino_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      treino_slots: {
        Row: {
          ativo: boolean
          capacidade_maxima: number
          cobranca: string
          created_at: string
          created_by: string | null
          data_fim: string | null
          data_unica: string | null
          dia_semana: number
          horario_fim: string
          horario_inicio: string
          id: string
          instrutor_id: string | null
          modalidade: string
          nome_atividade: string | null
          observacoes: string | null
          updated_at: string
          valor_avulso: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          capacidade_maxima?: number
          cobranca?: string
          created_at?: string
          created_by?: string | null
          data_fim?: string | null
          data_unica?: string | null
          dia_semana: number
          horario_fim: string
          horario_inicio: string
          id?: string
          instrutor_id?: string | null
          modalidade?: string
          nome_atividade?: string | null
          observacoes?: string | null
          updated_at?: string
          valor_avulso?: number | null
        }
        Update: {
          ativo?: boolean
          capacidade_maxima?: number
          cobranca?: string
          created_at?: string
          created_by?: string | null
          data_fim?: string | null
          data_unica?: string | null
          dia_semana?: number
          horario_fim?: string
          horario_inicio?: string
          id?: string
          instrutor_id?: string | null
          modalidade?: string
          nome_atividade?: string | null
          observacoes?: string | null
          updated_at?: string
          valor_avulso?: number | null
        }
        Relationships: []
      }
      treinos: {
        Row: {
          aluno_id: string
          autor_id: string
          conteudo: Json | null
          created_at: string
          data_inicio: string | null
          descricao: string
          id: string
          semanas: number
          status: string
          template_fase: string | null
          updated_at: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          autor_id: string
          conteudo?: Json | null
          created_at?: string
          data_inicio?: string | null
          descricao: string
          id?: string
          semanas?: number
          status?: string
          template_fase?: string | null
          updated_at?: string
          versao?: number
        }
        Update: {
          aluno_id?: string
          autor_id?: string
          conteudo?: Json | null
          created_at?: string
          data_inicio?: string | null
          descricao?: string
          id?: string
          semanas?: number
          status?: string
          template_fase?: string | null
          updated_at?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "treinos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treinos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      uploads: {
        Row: {
          aluno_id: string
          autor_id: string
          categoria: string | null
          created_at: string
          id: string
          nome_arquivo: string
          storage_path: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          autor_id: string
          categoria?: string | null
          created_at?: string
          id?: string
          nome_arquivo: string
          storage_path: string
          tipo: string
        }
        Update: {
          aluno_id?: string
          autor_id?: string
          categoria?: string | null
          created_at?: string
          id?: string
          nome_arquivo?: string
          storage_path?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "uploads_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uploads_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      uso_beneficios: {
        Row: {
          aluno_id: string
          beneficio_id: string
          cpf_hash: string
          created_at: string
          data_uso: string
          hora_uso: string
          id: string
          motivo_recusa: string | null
          origem_validacao: Database["public"]["Enums"]["uso_origem_validacao"]
          parceiro_id: string
          status_validacao: Database["public"]["Enums"]["uso_status_validacao"]
          token_validacao: string | null
          validado_por: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          beneficio_id: string
          cpf_hash: string
          created_at?: string
          data_uso?: string
          hora_uso?: string
          id?: string
          motivo_recusa?: string | null
          origem_validacao?: Database["public"]["Enums"]["uso_origem_validacao"]
          parceiro_id: string
          status_validacao: Database["public"]["Enums"]["uso_status_validacao"]
          token_validacao?: string | null
          validado_por?: string | null
        }
        Update: {
          aluno_id?: string
          beneficio_id?: string
          cpf_hash?: string
          created_at?: string
          data_uso?: string
          hora_uso?: string
          id?: string
          motivo_recusa?: string | null
          origem_validacao?: Database["public"]["Enums"]["uso_origem_validacao"]
          parceiro_id?: string
          status_validacao?: Database["public"]["Enums"]["uso_status_validacao"]
          token_validacao?: string | null
          validado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "uso_beneficios_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uso_beneficios_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "uso_beneficios_beneficio_id_fkey"
            columns: ["beneficio_id"]
            isOneToOne: false
            referencedRelation: "beneficios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uso_beneficios_parceiro_id_fkey"
            columns: ["parceiro_id"]
            isOneToOne: false
            referencedRelation: "parceiros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uso_beneficios_parceiro_id_fkey"
            columns: ["parceiro_id"]
            isOneToOne: false
            referencedRelation: "parceiros_publico"
            referencedColumns: ["id"]
          },
        ]
      }
      vendas: {
        Row: {
          aluno_id: string
          canal_pagamento: string | null
          catalogo_id: string
          cobranca_id: string | null
          created_at: string
          data_cancelamento: string | null
          data_venda: string
          desconto: number
          forma_pagamento: string | null
          id: string
          idempotency_key: string | null
          modalidade_pagamento: string | null
          motivo_cancelamento_id: string | null
          nome_snapshot: string
          observacao_cancelamento: string | null
          observacoes: string | null
          origem: string
          parcelas: number
          pix_aut_grupo_id: string | null
          plano_id: string | null
          status_pagamento: Database["public"]["Enums"]["venda_status"]
          taxa_mensal: number
          tipo: Database["public"]["Enums"]["venda_tipo"]
          tipo_cobranca: string | null
          updated_at: string
          valor: number
          valor_final: number
          vendedor_id: string | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          canal_pagamento?: string | null
          catalogo_id: string
          cobranca_id?: string | null
          created_at?: string
          data_cancelamento?: string | null
          data_venda?: string
          desconto?: number
          forma_pagamento?: string | null
          id?: string
          idempotency_key?: string | null
          modalidade_pagamento?: string | null
          motivo_cancelamento_id?: string | null
          nome_snapshot: string
          observacao_cancelamento?: string | null
          observacoes?: string | null
          origem?: string
          parcelas?: number
          pix_aut_grupo_id?: string | null
          plano_id?: string | null
          status_pagamento?: Database["public"]["Enums"]["venda_status"]
          taxa_mensal?: number
          tipo: Database["public"]["Enums"]["venda_tipo"]
          tipo_cobranca?: string | null
          updated_at?: string
          valor?: number
          valor_final?: number
          vendedor_id?: string | null
        }
        Update: {
          aluno_id?: string
          canal_pagamento?: string | null
          catalogo_id?: string
          cobranca_id?: string | null
          created_at?: string
          data_cancelamento?: string | null
          data_venda?: string
          desconto?: number
          forma_pagamento?: string | null
          id?: string
          idempotency_key?: string | null
          modalidade_pagamento?: string | null
          motivo_cancelamento_id?: string | null
          nome_snapshot?: string
          observacao_cancelamento?: string | null
          observacoes?: string | null
          origem?: string
          parcelas?: number
          pix_aut_grupo_id?: string | null
          plano_id?: string | null
          status_pagamento?: Database["public"]["Enums"]["venda_status"]
          taxa_mensal?: number
          tipo?: Database["public"]["Enums"]["venda_tipo"]
          tipo_cobranca?: string | null
          updated_at?: string
          valor?: number
          valor_final?: number
          vendedor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vendas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "vendas_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "cobrancas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_cartao_parcelado"
            referencedColumns: ["cobranca_id"]
          },
          {
            foreignKeyName: "vendas_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_mensalidades"
            referencedColumns: ["cobranca_id"]
          },
          {
            foreignKeyName: "vendas_motivo_cancelamento_id_fkey"
            columns: ["motivo_cancelamento_id"]
            isOneToOne: false
            referencedRelation: "cancelamento_motivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_pix_aut_grupo_id_fkey"
            columns: ["pix_aut_grupo_id"]
            isOneToOne: false
            referencedRelation: "pix_aut_grupos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "v_planos_base"
            referencedColumns: ["plano_id"]
          },
        ]
      }
      vendas_creditos_pos_pagamento: {
        Row: {
          credito_id: string
          liberado_em: string
          retirado_em: string | null
          venda_id: string
        }
        ComputedFields: never
        Insert: {
          credito_id: string
          liberado_em?: string
          retirado_em?: string | null
          venda_id: string
        }
        Update: {
          credito_id?: string
          liberado_em?: string
          retirado_em?: string | null
          venda_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendas_creditos_pos_pagamento_credito_id_fkey"
            columns: ["credito_id"]
            isOneToOne: false
            referencedRelation: "creditos_aluno"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_creditos_pos_pagamento_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: true
            referencedRelation: "v_cancelamentos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "vendas_creditos_pos_pagamento_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: true
            referencedRelation: "v_vendas_resumo"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "vendas_creditos_pos_pagamento_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: true
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_creditos_pos_pagamento_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: true
            referencedRelation: "vw_recebiveis_previstos_servicos"
            referencedColumns: ["venda_id"]
          },
        ]
      }
      webhook_events_rede: {
        Row: {
          event_id: string
          payload: NonNullable<Json>
          processed_at: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          payload: NonNullable<Json>
          processed_at?: string
        }
        Update: {
          event_id?: string
          payload?: NonNullable<Json>
          processed_at?: string
        }
        Relationships: []
      }
      whatsapp_conversas: {
        Row: {
          created_at: string
          id: string
          nao_lidas: number
          nome_contato: string | null
          telefone: string
          ultima_mensagem: string | null
          ultima_mensagem_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nao_lidas?: number
          nome_contato?: string | null
          telefone: string
          ultima_mensagem?: string | null
          ultima_mensagem_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nao_lidas?: number
          nome_contato?: string | null
          telefone?: string
          ultima_mensagem?: string | null
          ultima_mensagem_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_disparos_config: {
        Row: {
          atividades: string[] | null
          ativo: boolean
          categoria: string
          created_at: string
          descricao: string | null
          destinatario: string
          gatilho: string
          horario_fixo: string | null
          id: string
          modo_teste: boolean
          nome: string
          offset_min: number | null
          ordem: number
          telefone_fixo: string | null
          template_meta_nome: string | null
          template_texto: string
          updated_at: string
          variaveis_disponiveis: string[]
        }
        ComputedFields: never
        Insert: {
          atividades?: string[] | null
          ativo?: boolean
          categoria: string
          created_at?: string
          descricao?: string | null
          destinatario: string
          gatilho: string
          horario_fixo?: string | null
          id?: string
          modo_teste?: boolean
          nome: string
          offset_min?: number | null
          ordem?: number
          telefone_fixo?: string | null
          template_meta_nome?: string | null
          template_texto: string
          updated_at?: string
          variaveis_disponiveis?: string[]
        }
        Update: {
          atividades?: string[] | null
          ativo?: boolean
          categoria?: string
          created_at?: string
          descricao?: string | null
          destinatario?: string
          gatilho?: string
          horario_fixo?: string | null
          id?: string
          modo_teste?: boolean
          nome?: string
          offset_min?: number | null
          ordem?: number
          telefone_fixo?: string | null
          template_meta_nome?: string | null
          template_texto?: string
          updated_at?: string
          variaveis_disponiveis?: string[]
        }
        Relationships: []
      }
      whatsapp_disparos_log: {
        Row: {
          agenda_id: string | null
          aluno_id: string | null
          config_id: string | null
          created_at: string
          destinatario_nome: string | null
          destinatario_telefone: string | null
          erro_detalhe: string | null
          id: string
          mensagem_enviada: string | null
          referencia_data: string | null
          status: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          agenda_id?: string | null
          aluno_id?: string | null
          config_id?: string | null
          created_at?: string
          destinatario_nome?: string | null
          destinatario_telefone?: string | null
          erro_detalhe?: string | null
          id?: string
          mensagem_enviada?: string | null
          referencia_data?: string | null
          status?: string
          usuario_id?: string | null
        }
        Update: {
          agenda_id?: string | null
          aluno_id?: string | null
          config_id?: string | null
          created_at?: string
          destinatario_nome?: string | null
          destinatario_telefone?: string | null
          erro_detalhe?: string | null
          id?: string
          mensagem_enviada?: string | null
          referencia_data?: string | null
          status?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_disparos_log_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "agenda_servicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_disparos_log_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "v_servicos_agenda"
            referencedColumns: ["agenda_id"]
          },
          {
            foreignKeyName: "whatsapp_disparos_log_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_disparos_log_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "whatsapp_disparos_log_config_id_fkey"
            columns: ["config_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_disparos_config"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_events: {
        Row: {
          created_at: string
          id: string
          payload: Json | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          payload?: Json | null
          type?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          payload?: Json | null
          type?: string | null
        }
        Relationships: []
      }
      whatsapp_mensagens: {
        Row: {
          conteudo: string | null
          conversa_id: string
          created_at: string
          direcao: string
          enviado_por: string | null
          id: string
          media_id: string | null
          media_mime: string | null
          media_path: string | null
          reacao_a_wamid: string | null
          status: string
          tipo: string
          wamid: string | null
        }
        ComputedFields: never
        Insert: {
          conteudo?: string | null
          conversa_id: string
          created_at?: string
          direcao: string
          enviado_por?: string | null
          id?: string
          media_id?: string | null
          media_mime?: string | null
          media_path?: string | null
          reacao_a_wamid?: string | null
          status?: string
          tipo?: string
          wamid?: string | null
        }
        Update: {
          conteudo?: string | null
          conversa_id?: string
          created_at?: string
          direcao?: string
          enviado_por?: string | null
          id?: string
          media_id?: string | null
          media_mime?: string | null
          media_path?: string | null
          reacao_a_wamid?: string | null
          status?: string
          tipo?: string
          wamid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_mensagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      inadimplencias_view: {
        Row: {
          aluno_id: string | null
          cobranca_id: string | null
          contrato_id: string | null
          created_at: string | null
          data_regularizacao: string | null
          data_vencimento: string | null
          dias_atraso: number | null
          id: string | null
          notificacoes: Json | null
          status: string | null
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          cobranca_id?: string | null
          contrato_id?: string | null
          created_at?: string | null
          data_regularizacao?: string | null
          data_vencimento?: string | null
          dias_atraso?: never
          id?: string | null
          notificacoes?: Json | null
          status?: string | null
          valor?: number | null
        }
        Update: {
          aluno_id?: string | null
          cobranca_id?: string | null
          contrato_id?: string | null
          created_at?: string | null
          data_regularizacao?: string | null
          data_vencimento?: string | null
          dias_atraso?: never
          id?: string | null
          notificacoes?: Json | null
          status?: string | null
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "inadimplencias_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inadimplencias_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "inadimplencias_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "cobrancas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inadimplencias_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_cartao_parcelado"
            referencedColumns: ["cobranca_id"]
          },
          {
            foreignKeyName: "inadimplencias_cobranca_id_fkey"
            columns: ["cobranca_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_mensalidades"
            referencedColumns: ["cobranca_id"]
          },
          {
            foreignKeyName: "inadimplencias_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inadimplencias_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "vw_contratos_vencendo"
            referencedColumns: ["contrato_id"]
          },
        ]
      }
      parceiros_publico: {
        Row: {
          ativo: boolean | null
          categoria: string | null
          descricao: string | null
          endereco: string | null
          id: string | null
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          modo_validacao:
            | Database["public"]["Enums"]["parceiro_modo_validacao"]
            | null
          nome: string | null
          pontuacao_engajamento: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          categoria?: string | null
          descricao?: string | null
          endereco?: string | null
          id?: string | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          modo_validacao?:
            | Database["public"]["Enums"]["parceiro_modo_validacao"]
            | null
          nome?: string | null
          pontuacao_engajamento?: number | null
        }
        Update: {
          ativo?: boolean | null
          categoria?: string | null
          descricao?: string | null
          endereco?: string | null
          id?: string | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          modo_validacao?:
            | Database["public"]["Enums"]["parceiro_modo_validacao"]
            | null
          nome?: string | null
          pontuacao_engajamento?: number | null
        }
        Relationships: []
      }
      v_audit_resumo: {
        Row: {
          created_at: string | null
          dados_antes: Json | null
          dados_depois: Json | null
          id: string | null
          operacao: string | null
          registro_id: string | null
          tabela: string | null
          tipo_operacao: string | null
          user_id: string | null
          usuario_email: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_cancelamentos: {
        Row: {
          aluno_id: string | null
          aluno_nome: string | null
          data_cancelamento: string | null
          data_venda: string | null
          dias_ate_cancelar: number | null
          motivo_cancelamento_id: string | null
          motivo_nome: string | null
          motivo_slug: string | null
          observacao_cancelamento: string | null
          plano_tipo: string | null
          responsavel_id: string | null
          valor_final: number | null
          venda_id: string | null
          vendedor_id: string | null
          vendedor_nome: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "vendas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "vendas_motivo_cancelamento_id_fkey"
            columns: ["motivo_cancelamento_id"]
            isOneToOne: false
            referencedRelation: "cancelamento_motivos"
            referencedColumns: ["id"]
          },
        ]
      }
      v_crm_pipeline: {
        Row: {
          aluno_id: string | null
          aluno_nome: string | null
          aluno_status: string | null
          from_stage: string | null
          from_stage_id: string | null
          funnel: string | null
          moved_at: string | null
          moved_by_user_id: string | null
          movement_id: string | null
          responsavel_id: string | null
          time_in_previous_stage: string | null
          to_stage: string | null
          to_stage_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "pipeline_movements_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_movements_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "pipeline_movements_from_stage_id_fkey"
            columns: ["from_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_movements_to_stage_id_fkey"
            columns: ["to_stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      v_equipe_produtividade: {
        Row: {
          agendamentos: number | null
          alunos_ativos: number | null
          avaliacoes_30d: number | null
          nome: string | null
          profissional_id: string | null
          tarefas_concluidas_30d: number | null
          vendas_pagas_30d: number | null
        }
        ComputedFields: never
        Insert: {
          agendamentos?: never
          alunos_ativos?: never
          avaliacoes_30d?: never
          nome?: string | null
          profissional_id?: string | null
          tarefas_concluidas_30d?: never
          vendas_pagas_30d?: never
        }
        Update: {
          agendamentos?: never
          alunos_ativos?: never
          avaliacoes_30d?: never
          nome?: string | null
          profissional_id?: string | null
          tarefas_concluidas_30d?: never
          vendas_pagas_30d?: never
        }
        Relationships: []
      }
      v_financeiro_aberto: {
        Row: {
          aluno_id: string | null
          aluno_nome: string | null
          dias_atraso: number | null
          numero: number | null
          pagamento_id: string | null
          parcela_id: string | null
          responsavel_id: string | null
          status: string | null
          telefone: string | null
          valor: number | null
          vencimento: string | null
          venda_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "pagamento_parcelas_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "pagamentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_cancelamentos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "pagamentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_vendas_resumo"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "pagamentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_servicos"
            referencedColumns: ["venda_id"]
          },
        ]
      }
      v_financeiro_recebimentos: {
        Row: {
          aluno_id: string | null
          aluno_nome: string | null
          data_pagamento: string | null
          forma_pagamento: string | null
          mes_pagamento: string | null
          numero: number | null
          pagamento_id: string | null
          parcela_id: string | null
          status: string | null
          valor: number | null
          vencimento: string | null
          venda_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "pagamento_parcelas_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "pagamentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_cancelamentos"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "pagamentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "v_vendas_resumo"
            referencedColumns: ["venda_id"]
          },
          {
            foreignKeyName: "pagamentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vw_recebiveis_previstos_servicos"
            referencedColumns: ["venda_id"]
          },
        ]
      }
      v_funil_conversao: {
        Row: {
          alunos: number | null
          alunos_ativos: number | null
          inativos: number | null
          mes: string | null
          perdidos: number | null
          prospects: number | null
          responsavel_id: string | null
          total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_planos_base: {
        Row: {
          aluno_id: string | null
          aluno_nome: string | null
          ativo: boolean | null
          data_fim: string | null
          data_inicio: string | null
          dias_no_plano: number | null
          duracao_meses: number | null
          plano_id: string | null
          proxima_renovacao: string | null
          renovacao_automatica: boolean | null
          responsavel_id: string | null
          situacao: string | null
          tipo: string | null
          valor: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "planos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      v_servicos_agenda: {
        Row: {
          agenda_id: string | null
          aluno_id: string | null
          aluno_nome: string | null
          atividade: string | null
          comparecimento: boolean | null
          data_especifica: string | null
          dia_semana: number | null
          horario_fim: string | null
          horario_inicio: string | null
          local: string | null
          presenca_marcada: boolean | null
          profissional_id: string | null
          profissional_nome: string | null
          tipo: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_tecnico_alertas: {
        Row: {
          aluno_id: string | null
          avaliacao_atrasada: boolean | null
          frequencia_semanal: number | null
          nome: string | null
          responsavel_id: string | null
          treino_desatualizado: boolean | null
          ultima_avaliacao: string | null
          ultimo_treino_atualizado: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_vendas_resumo: {
        Row: {
          aluno_id: string | null
          aluno_nome: string | null
          data_venda: string | null
          desconto: number | null
          duracao_meses: number | null
          forma_pagamento: string | null
          item: string | null
          mes: string | null
          parcelas: number | null
          plano_id: string | null
          plano_tipo: string | null
          responsavel_id: string | null
          status_pagamento: Database["public"]["Enums"]["venda_status"] | null
          tipo: Database["public"]["Enums"]["venda_tipo"] | null
          valor: number | null
          valor_final: number | null
          venda_id: string | null
          vendedor_id: string | null
          vendedor_nome: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "vendas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "vendas_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "v_planos_base"
            referencedColumns: ["plano_id"]
          },
        ]
      }
      vw_contratos_vencendo: {
        Row: {
          aluno_id: string | null
          aluno_nome: string | null
          contrato_id: string | null
          data_fim: string | null
          dias_restantes: number | null
          plano_tipo: string | null
          renovacao_automatica: boolean | null
          valor_cobrado: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "contratos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      vw_recebidos_periodo: {
        Row: {
          aluno_id: string | null
          aluno_nome: string | null
          bandeira: string | null
          data_recebimento_prevista: string | null
          data_vencimento: string | null
          descricao: string | null
          forma_pagamento: string | null
          id: string | null
          ja_cobrado: boolean | null
          origem: string | null
          recebido: boolean | null
          taxa_percentual: number | null
          valor_bruto: number | null
          valor_liquido: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_recebiveis_previstos_cartao_parcelado: {
        Row: {
          aluno_id: string | null
          aluno_nome: string | null
          bandeira: string | null
          cobranca_id: string | null
          contrato_id: string | null
          data_recebimento_prevista: string | null
          numero_parcela: number | null
          origem: string | null
          plano_tipo: string | null
          taxa_percentual: number | null
          total_parcelas: number | null
          valor_bruto: number | null
          valor_liquido: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cobrancas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobrancas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "cobrancas_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobrancas_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "vw_contratos_vencendo"
            referencedColumns: ["contrato_id"]
          },
        ]
      }
      vw_recebiveis_previstos_futuros_cartao: {
        Row: {
          aluno_id: string | null
          aluno_nome: string | null
          bandeira: string | null
          cobranca_id: string | null
          contrato_id: string | null
          data_recebimento_prevista: string | null
          numero_parcela: number | null
          origem: string | null
          plano_tipo: string | null
          taxa_percentual: number | null
          total_parcelas: number | null
          valor_bruto: number | null
          valor_liquido: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_recebiveis_previstos_mensalidades: {
        Row: {
          adquirente: string | null
          aluno_id: string | null
          aluno_nome: string | null
          bandeira: string | null
          bandeira_de_cartao_salvo: boolean | null
          cobranca_id: string | null
          contrato_id: string | null
          data_recebimento_prevista: string | null
          data_vencimento: string | null
          forma_pagamento: string | null
          origem: string | null
          plano_tipo: string | null
          prazo_recebimento_dias: number | null
          prazo_unidade: string | null
          status_cobranca: string | null
          taxa_percentual: number | null
          taxa_via_bandeira_padrao: boolean | null
          valor_bruto: number | null
          valor_liquido: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cobrancas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobrancas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
          {
            foreignKeyName: "cobrancas_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobrancas_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "vw_contratos_vencendo"
            referencedColumns: ["contrato_id"]
          },
        ]
      }
      vw_recebiveis_previstos_produtos: {
        Row: {
          adquirente: string | null
          aluno_id: string | null
          aluno_nome: string | null
          bandeira: string | null
          data_recebimento_prevista: string | null
          data_vencimento: string | null
          forma_pagamento: string | null
          forma_pagamento_assumida: boolean | null
          origem: string | null
          pedido_id: string | null
          prazo_recebimento_dias: number | null
          prazo_unidade: string | null
          taxa_percentual: number | null
          valor_bruto: number | null
          valor_liquido: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "pedidos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      vw_recebiveis_previstos_servicos: {
        Row: {
          adquirente: string | null
          aluno_id: string | null
          aluno_nome: string | null
          bandeira: string | null
          data_recebimento_prevista: string | null
          data_vencimento: string | null
          descricao: string | null
          forma_pagamento: string | null
          forma_pagamento_assumida: boolean | null
          numero_parcela: number | null
          origem: string | null
          prazo_recebimento_dias: number | null
          prazo_unidade: string | null
          taxa_percentual: number | null
          total_parcelas: number | null
          valor_bruto: number | null
          valor_liquido: number | null
          venda_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "vendas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "v_tecnico_alertas"
            referencedColumns: ["aluno_id"]
          },
        ]
      }
      vw_recebiveis_previstos_todos: {
        Row: {
          aluno_id: string | null
          aluno_nome: string | null
          bandeira: string | null
          bandeira_de_cartao_salvo: boolean | null
          data_recebimento_prevista: string | null
          data_vencimento: string | null
          descricao: string | null
          forma_pagamento: string | null
          id: string | null
          ja_cobrado: boolean | null
          origem: string | null
          taxa_percentual: number | null
          valor_bruto: number | null
          valor_liquido: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      aluno_user_id: { Args: { p_aluno_id: string }; Returns: string }
      ativar_treinos_agendados: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      festa_acompanhantes_validos: { Args: { valor: Json }; Returns: boolean }
      fn_acordo_intervalo_vigente: {
        Args: { _data: string; _usuario: string }
        Returns: Database["public"]["Enums"]["tipo_acordo_intervalo"]
      }
      fn_admin_alunos_vinculo_integridade: {
        Args: Record<PropertyKey, never>
        Returns: {
          aluno_email: string
          aluno_id: string
          auth_email: string
          motivo: string
          nome: string
          user_id: string
        }[]
      }
      fn_admin_calendario_aluno: {
        Args: { p_acao: string; p_aluno_id?: string }
        Returns: Json
      }
      fn_admin_fix_timezone_divergencias: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fn_admin_tarefas_pipeline: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fn_agenda_estornar_credito_por_agenda: {
        Args: { _agenda_id: string; _motivo?: string }
        Returns: undefined
      }
      fn_agendar_reavaliacoes_pendentes: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_agendar_servico:
        | {
            Args: {
              _aluno_id: string
              _data_hora: string
              _observacoes?: string
              _profissional_id?: string
              _servico_catalogo_id: string
            }
            Returns: Json
          }
        | {
            Args: { p_agenda_servico_id: string; p_data: string }
            Returns: Json
          }
      fn_agendar_servico_equipe: {
        Args: {
          p_agenda_servico_id: string
          p_aluno_id: string
          p_data: string
        }
        Returns: Json
      }
      fn_agendar_treino: {
        Args: { p_data: string; p_slot_id: string }
        Returns: Json
      }
      fn_agendar_treino_equipe: {
        Args: {
          p_agenda_servico_id?: string
          p_aluno_id: string
          p_data: string
          p_ignorar_capacidade?: boolean
          p_slot_id: string
        }
        Returns: Json
      }
      fn_alinhar_plano_ao_contrato: {
        Args: { p_plano_id: string }
        Returns: string
      }
      fn_alterar_tipo_cobranca_contrato: {
        Args: {
          p_aplicar_taxa?: boolean
          p_contrato_id: string
          p_dia_venc: number
          p_forma: string
          p_parcelas: number
          p_primeiro_venc?: string
          p_tipo: string
        }
        Returns: Json
      }
      fn_aluno_calendario_feed: {
        Args: { p_registrar?: boolean; p_token: string }
        Returns: Json
      }
      fn_aluno_eh_livre: { Args: { p_aluno_id: string }; Returns: boolean }
      fn_aluno_inativo: { Args: { _aluno_id: string }; Returns: boolean }
      fn_aluno_last_access: { Args: { _aluno_id: string }; Returns: Json }
      fn_aluno_somente_online: {
        Args: { p_aluno_id: string }
        Returns: boolean
      }
      fn_alunos_agendaveis_equipe: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          nome: string
          responsavel_id: string
          status: string
        }[]
      }
      fn_auditoria_fiscal_agenda_servicos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_auditoria_fiscal_contratos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_auditoria_fiscal_creditos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_auditoria_fiscal_pagamentos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_auditoria_fiscal_pipeline: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_calcular_dsr_comissoes: { Args: { p_mes: string }; Returns: Json }
      fn_calcular_rescisao: {
        Args: { p_contrato_id: string; p_data_cancelamento?: string }
        Returns: Json
      }
      fn_calendario_equipe: {
        Args: { p_fim: string; p_incluir_grade?: boolean; p_inicio: string }
        Returns: {
          aluno_nome: string
          consultor_id: string
          cor: string
          fim: string
          grade: boolean
          id: string
          inicio: string
          meu: boolean
          origem: string
          participantes: string[]
          profissional_id: string
          tipo: string
          titulo: string
        }[]
      }
      fn_call_edge_function: {
        Args: { p_body: Json; p_name: string }
        Returns: undefined
      }
      fn_cancelar_agendamento_servico: {
        Args: { p_agenda_id: string }
        Returns: Json
      }
      fn_cancelar_treino_agendamento: {
        Args: { p_agendamento_id: string }
        Returns: Json
      }
      fn_carteira_ativos_por_profissional: {
        Args: Record<PropertyKey, never>
        Returns: {
          profissional_id: string
          qtd_alunos: number
        }[]
      }
      fn_carteira_total_ativos: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_cartoes_cobraveis: {
        Args: { p_aluno_id: string }
        Returns: {
          apto: boolean
          brand: string
          expiration_month: number
          expiration_year: number
          id: string
          is_default: boolean
          last4: string
          motivo_inapto: string
        }[]
      }
      fn_check_rate_limit: {
        Args: { p_aluno_id: string; p_janela: number; p_limite: number }
        Returns: boolean
      }
      fn_checkout_2027_aceitar: {
        Args: {
          p: Json
          p_chave: string
          p_ip: string
          p_proposta_id: string
          p_user_agent: string
        }
        Returns: Json
      }
      fn_checkout_2027_alterar: {
        Args: { p: Json; p_chave: string; p_ip: string; p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_anexo_gravar: {
        Args: { p_proposta_id: string }
        Returns: string
      }
      fn_checkout_2027_ativar: {
        Args: { p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_ativar_admin: {
        Args: { p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_ativar_seguro: {
        Args: { p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_ativo: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_checkout_2027_calcular: {
        Args: { p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_cartao_combinar: {
        Args: { p_chave: string; p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_cartao_divergente_aviso: {
        Args: { p_proposta_id: string }
        Returns: undefined
      }
      fn_checkout_2027_cartao_elegivel: { Args: { c: Json }; Returns: boolean }
      fn_checkout_2027_cartao_liquidado: {
        Args: {
          p_autorizacao: string
          p_nsu: string
          p_parcelas: number
          p_raw: Json
          p_return_code: string
          p_tentativa_id: string
          p_tid: string
          p_valor_centavos: number
        }
        Returns: Json
      }
      fn_checkout_2027_cartao_real: {
        Args: { p_proposta_id: string }
        Returns: boolean
      }
      fn_checkout_2027_cartao_recusado_aviso: {
        Args: { p_proposta_id: string }
        Returns: undefined
      }
      fn_checkout_2027_cartao_reservar: {
        Args: {
          p_chave: string
          p_ip: string
          p_parcelas?: number
          p_proposta_id: string
        }
        Returns: Json
      }
      fn_checkout_2027_cartao_resultado: {
        Args: { p_motivo: string; p_status: string; p_tentativa_id: string }
        Returns: Json
      }
      fn_checkout_2027_cartao_salvar: {
        Args: { p_proposta_id: string }
        Returns: string
      }
      fn_checkout_2027_cartao_simulado: {
        Args: { p_proposta_id: string }
        Returns: boolean
      }
      fn_checkout_2027_contrato_gerar: {
        Args: { p: Json; p_chave: string; p_ip: string; p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_dados_contratante: {
        Args: { p_chave: string; p_ip: string; p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_email_completo: {
        Args: { p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_email_dados: {
        Args: { p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_email_reservar: {
        Args: { p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_email_resultado: {
        Args: { p_enviado: boolean; p_erro: string; p_proposta_id: string }
        Returns: undefined
      }
      fn_checkout_2027_estado: {
        Args: { p_chave: string; p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_hash: { Args: { p: string }; Returns: string }
      fn_checkout_2027_iniciar: {
        Args: { p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_ja_aprovado: {
        Args: { p_proposta_id: string }
        Returns: boolean
      }
      fn_checkout_2027_liberado: {
        Args: { p_proposta_id: string }
        Returns: boolean
      }
      fn_checkout_2027_marcar_teste_admin: {
        Args: { p_proposta_id: string; p_user_id: string }
        Returns: boolean
      }
      fn_checkout_2027_pagamento_iniciar: {
        Args: {
          p_chave: string
          p_ip: string
          p_parcelas?: number
          p_proposta_id: string
          p_tipo: string
        }
        Returns: Json
      }
      fn_checkout_2027_pagamento_status: {
        Args: { p_chave: string; p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_pix_liquidado: {
        Args: {
          p_e2e: string
          p_raw?: Json
          p_txid: string
          p_valor_centavos: number
        }
        Returns: Json
      }
      fn_checkout_2027_pos_pagamento: {
        Args: { p_proposta_id: string }
        Returns: string
      }
      fn_checkout_2027_recorrencia_real: {
        Args: { p_proposta_id: string }
        Returns: boolean
      }
      fn_checkout_2027_revisar: {
        Args: { p_chave: string; p_ip: string; p_proposta_id: string }
        Returns: Json
      }
      fn_checkout_2027_sessao: {
        Args: { p_chave: string; p_proposta_id: string }
        Returns: {
          aceite_id: string | null
          aluno_ativado_id: string | null
          aluno_id: string | null
          aluno_suspeito_id: string | null
          assinatura_cancelada_em: string | null
          assinatura_cancelada_por: string | null
          ativacao_erro: string | null
          ativacao_erro_em: string | null
          ativacao_vinculo: string | null
          ativada_em: string | null
          chave_sessao_hash: string | null
          configuracao: NonNullable<Json>
          consentimento_contato_em: string | null
          contratante: Json | null
          contrato_id: string | null
          corrida: boolean
          corrida_valor_mensal: number | null
          cpf_cifrado: string | null
          cpf_hash: string | null
          cpf_ultimos3: string | null
          created_at: string
          criado_por: string | null
          email: string
          email_confirmacao_enviado_em: string | null
          email_confirmacao_erro: string | null
          email_confirmacao_reservado_em: string | null
          etapa_atualizada_em: string | null
          etapa_checkout: string | null
          expira_em: string | null
          familia: string
          forma_plano: string
          forma_servicos: string | null
          frequencia: string
          id: string
          lead_erro: string | null
          nome: string
          notificacao_ativacao_id: string | null
          notificacao_cartao_combinar_id: string | null
          notificacao_cartao_divergente_id: string | null
          notificacao_cartao_recusado_id: string | null
          notificacao_pagamento_id: string | null
          notificacao_pix_aut_id: string | null
          origem: string
          pagamento_nsu: string | null
          pagamento_parcelas: number | null
          pagamento_ref: string | null
          pagamento_tid_mascarado: string | null
          pagamento_tipo: string | null
          pago_em: string | null
          parcelas_plano: number
          parcelas_servicos: number | null
          pix_aut_atualizado_em: string | null
          pix_aut_codigos: number
          pix_aut_estado: string | null
          pix_automatico: boolean
          plano_codigo: string
          previa: boolean
          revisao: Json | null
          servicos_codigos: string[]
          status: string
          status_real: string | null
          teste_admin: boolean
          tipo_identificacao: string
          updated_at: string
          valor_total_centavos: number
          venda_id: string | null
          verificacao_id: string | null
          verificacao_vinculo: string
          vinculo_por_telefone: boolean
          whatsapp: string
        }
        SetofOptions: {
          from: "*"
          to: "propostas_planos_2027"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_checkout_2027_simular_resultado: {
        Args: { p_resultado: string; p_tentativa_id: string }
        Returns: Json
      }
      fn_checkout_2027_template: {
        Args: {
          p_familia: string
          p_forma_plano: string
          p_proposta_id: string
        }
        Returns: {
          ativo: boolean
          conteudo: string
          created_at: string
          criado_por: string | null
          forma_pagamento: string
          id: string
          nome: string
          plano_tipo: string
          updated_at: string
          versao: number
        }
        SetofOptions: {
          from: "*"
          to: "contrato_templates"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_checkout_2027_tentativa_atualizar: {
        Args: {
          p_motivo: string
          p_ref: string
          p_status: string
          p_tentativa_id: string
        }
        Returns: Json
      }
      fn_checkout_2027_tentativa_json: {
        Args: {
          t: Omit<
            Database["public"]["Tables"]["checkout_2027_tentativas"]["Row"],
            Database["public"]["Tables"]["checkout_2027_tentativas"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      fn_checkout_2027_teste: {
        Args: { p_proposta_id: string }
        Returns: boolean
      }
      fn_cliente_desde: { Args: { p_aluno: string }; Returns: string }
      fn_clube_adicionar_pontos: {
        Args: {
          p_acao: string
          p_aluno_id: string
          p_created_by?: string
          p_motivo_manual?: string
          p_pontos_manual?: number
          p_referencia_id?: string
          p_referencia_tipo?: string
        }
        Returns: Json
      }
      fn_clube_ajuste_manual_pontos: {
        Args: {
          p_aluno_id: string
          p_motivo_manual: string
          p_pontos_manual: number
        }
        Returns: Json
      }
      fn_clube_avaliar_conquistas: {
        Args: { p_aluno_id: string }
        Returns: undefined
      }
      fn_clube_check_divergencias: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_clube_conceder_badge: {
        Args: { p_aluno_id: string; p_badge_nome: string }
        Returns: boolean
      }
      fn_clube_dashboard: { Args: { _periodo_dias?: number }; Returns: Json }
      fn_clube_generate_qr_token: { Args: { _aluno_id: string }; Returns: Json }
      fn_clube_hash_cpf: { Args: { _cpf: string }; Returns: string }
      fn_clube_marcar_alerta_lido: {
        Args: { _alerta_id: string }
        Returns: undefined
      }
      fn_clube_meu_plano: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_clube_nivel_por_plano: { Args: { _aluno_id: string }; Returns: Json }
      fn_clube_plano_info: { Args: { p_aluno_id: string }; Returns: Json }
      fn_clube_regras_portal: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_clube_resgatar: { Args: { p_recompensa_id: string }; Returns: Json }
      fn_clube_resgates_limite_mes: {
        Args: Record<PropertyKey, never>
        Returns: {
          disponivel_em: string
          limite_mensal: number
          recompensa_id: string
          resgates_mes: number
        }[]
      }
      fn_clube_resync_todos: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_clube_resync_todos_safe: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_clube_semanas_seguidas: {
        Args: { p_aluno_id: string }
        Returns: number
      }
      fn_clube_sync_membro: { Args: { _aluno_id: string }; Returns: undefined }
      fn_clube_validar_token: {
        Args: { _beneficio_id: string; _token: string }
        Returns: Json
      }
      fn_cobranca_saldo_estornavel: {
        Args: { _cobranca_id: string }
        Returns: {
          cobranca_id: string
          saldo_estornavel: number
          tid: string
          total_estornado: number
          valor_pago: number
        }[]
      }
      fn_comissao_af_ativa: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_comissao_aprovar: { Args: { _ids: string[] }; Returns: number }
      fn_comissao_valor: {
        Args: { _tipo: Database["public"]["Enums"]["comissao_tipo"] }
        Returns: number
      }
      fn_comunidade_clube_em_comum: {
        Args: { p_a: string; p_b: string }
        Returns: boolean
      }
      fn_comunidade_compartilhar: {
        Args: {
          p_audiencia?: string
          p_foto_path?: string
          p_referencia_id: string
          p_tipo: string
        }
        Returns: string
      }
      fn_comunidade_compartilhaveis: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_comunidade_criar_clube:
        | {
            Args: { p_descricao: string; p_modalidade: string; p_nome: string }
            Returns: Json
          }
        | {
            Args: {
              p_capa_url: string
              p_descricao: string
              p_modalidade: string
              p_nome: string
            }
            Returns: Json
          }
      fn_comunidade_entrar: { Args: { p_clube_id: string }; Returns: Json }
      fn_comunidade_feed: {
        Args: { p_antes?: string; p_filtro?: string; p_limite?: number }
        Returns: {
          audiencia: string
          created_at: string
          eh_meu: boolean
          eu_reagi: boolean
          foto_path: string
          id: string
          nome: string
          payload: Json
          plano_chave: string
          reacoes: number
          tipo: string
        }[]
      }
      fn_comunidade_feed_aceitar: {
        Args: { p_versao?: string }
        Returns: undefined
      }
      fn_comunidade_feed_apagar: { Args: { p_post: string }; Returns: string }
      fn_comunidade_feed_denunciar: {
        Args: { p_motivo?: string; p_post: string }
        Returns: undefined
      }
      fn_comunidade_feed_desreagir: {
        Args: { p_post: string }
        Returns: undefined
      }
      fn_comunidade_feed_dispensar_denuncias: {
        Args: { p_post: string }
        Returns: undefined
      }
      fn_comunidade_feed_expirar: {
        Args: Record<PropertyKey, never>
        Returns: {
          foto_path: string
          post_id: string
        }[]
      }
      fn_comunidade_feed_foto_visivel: {
        Args: { p_nome: string }
        Returns: boolean
      }
      fn_comunidade_feed_fotos_apagadas: {
        Args: { p_posts: string[] }
        Returns: undefined
      }
      fn_comunidade_feed_moderar: {
        Args: { p_acao: string; p_post: string }
        Returns: string
      }
      fn_comunidade_feed_participa: {
        Args: { p_aluno: string }
        Returns: boolean
      }
      fn_comunidade_feed_pode_publicar: {
        Args: { p_aluno: string }
        Returns: boolean
      }
      fn_comunidade_feed_pode_ver: {
        Args: { p_eu: string; p_post: string }
        Returns: boolean
      }
      fn_comunidade_feed_reagir: {
        Args: { p_post: string }
        Returns: undefined
      }
      fn_comunidade_feed_revogar: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      fn_comunidade_feed_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_comunidade_feed_suspender: {
        Args: { p_aluno: string; p_suspender: boolean }
        Returns: undefined
      }
      fn_comunidade_meu_aluno: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fn_comunidade_meus_clubes: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_comunidade_moderar: {
        Args: { p_acao: string; p_clube_id: string; p_motivo?: string }
        Returns: Json
      }
      fn_comunidade_nome_abreviado: {
        Args: { p_nome: string }
        Returns: string
      }
      fn_comunidade_ranking_clube: {
        Args: { p_clube_id: string; p_mes?: string }
        Returns: {
          dias: number
          eh_voce: boolean
          nome: string
          plano_chave: string
          posicao: number
        }[]
      }
      fn_comunidade_ranking_geral: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_comunidade_ranking_interno: {
        Args: { p_clube_id: string; p_mes: string }
        Returns: {
          aluno_id: string
          dias: number
          nome: string
          plano_chave: string
          posicao: number
        }[]
      }
      fn_comunidade_sair: { Args: { p_clube_id: string }; Returns: Json }
      fn_conciliacao_pode_editar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_conciliar_saida_despesa: {
        Args: { p_despesa_id: string; p_movimento_id: string }
        Returns: Json
      }
      fn_conciliar_saida_multiplas: {
        Args: {
          p_creditos?: Json
          p_despesa_ids: string[]
          p_movimento_id: string
        }
        Returns: Json
      }
      fn_conciliar_saida_nova_despesa: {
        Args: {
          p_categoria_id: string
          p_descricao: string
          p_forma_pagamento?: string
          p_fornecedor_id?: string
          p_movimento_id: string
          p_observacao?: string
          p_tipo: string
        }
        Returns: string
      }
      fn_conciliar_saida_vincular_conciliada: {
        Args: { p_despesa_id: string; p_movimento_id: string }
        Returns: Json
      }
      fn_consultas_2027_aceitar: {
        Args: {
          p_chave: string
          p_forma: string
          p_hash: string
          p_parcelas: number
          p_proposta_id: string
          p_user_agent?: string
        }
        Returns: Json
      }
      fn_consultas_2027_cartao_liquidado: {
        Args: {
          p_autorizacao: string
          p_nsu: string
          p_parcelas: number
          p_return_code: string
          p_tentativa_id: string
          p_tid: string
          p_valor_centavos: number
        }
        Returns: Json
      }
      fn_consultas_2027_cartao_resultado: {
        Args: { p_motivo: string; p_status: string; p_tentativa_id: string }
        Returns: Json
      }
      fn_consultas_2027_estado: {
        Args: { p_chave: string; p_proposta_id: string }
        Returns: Json
      }
      fn_consultas_2027_reservar: {
        Args: { p_chave: string; p_obrigacao_id: string }
        Returns: Json
      }
      fn_consultas_2027_resultado_simulado: {
        Args: { p_chave: string; p_resultado: string; p_tentativa_id: string }
        Returns: Json
      }
      fn_consultas_2027_termo: {
        Args: {
          p_chave: string
          p_forma: string
          p_parcelas: number
          p_proposta_id: string
        }
        Returns: Json
      }
      fn_consultas_2027_vender: {
        Args: { p_obrigacao_id: string }
        Returns: Json
      }
      fn_convert_lead_to_prospect: {
        Args: {
          _aluno_id: string
          _atividade_fisica?: string
          _data_nascimento?: string
          _email?: string
          _limitacoes?: string
          _objetivo_treinamento?: string
          _origem?: string
          _sexo?: string
        }
        Returns: undefined
      }
      fn_converter_em_avulso: {
        Args: { _aluno_id: string; _observacao?: string }
        Returns: undefined
      }
      fn_coordenador_tarefas: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fn_corrida_bonus_semestral_consumir: {
        Args: { p_venda_id: string }
        Returns: {
          dentro_do_limite: boolean
          registrado: boolean
          vagas_totais: number
          vagas_utilizadas: number
        }[]
      }
      fn_corrida_consumir_vaga_nb: {
        Args: Record<PropertyKey, never>
        Returns: {
          consumida: boolean
          vagas_totais: number
          vagas_utilizadas: number
        }[]
      }
      fn_cpf_digitos_validos: { Args: { p: string }; Returns: boolean }
      fn_creditos_atividade_de_servico: {
        Args: { _tipo_servico: string }
        Returns: string
      }
      fn_creditos_mensais_2027: { Args: { p_data?: string }; Returns: Json }
      fn_criar_contrato_recorrencia:
        | {
            Args: {
              p_aluno_id: string
              p_cartao_token_id?: string
              p_data_inicio: string
              p_forma_pagamento: string
              p_plano_id: string
              p_primeira_paga?: boolean
              p_taxa_mensal: number
              p_valor_mensal: number
              p_venda_id: string
            }
            Returns: string
          }
        | {
            Args: {
              p_aluno_id: string
              p_cartao_token_id?: string
              p_data_inicio: string
              p_forma_pagamento: string
              p_plano_id: string
              p_primeira_paga?: boolean
              p_servicos_inclusos?: Json
              p_taxa_mensal: number
              p_valor_mensal: number
              p_venda_id: string
            }
            Returns: string
          }
      fn_criar_contrato_tradicional: {
        Args: {
          p_aluno_id: string
          p_data_inicio: string
          p_forma_pagamento: string
          p_parcelas: number
          p_plano_id: string
          p_servicos_inclusos?: Json
          p_status_pagamento?: string
          p_valor_total: number
          p_venda_id: string
        }
        Returns: string
      }
      fn_criar_contrato_tradicional_retroativa: {
        Args: { p: Json }
        Returns: string
      }
      fn_criar_link_contrato: {
        Args: { p_contrato_documento_id: string }
        Returns: Json
      }
      fn_criar_tarefa_reavaliacao: {
        Args: { _aluno_id: string; _criado_por: string; _data_ultima: string }
        Returns: string
      }
      fn_criar_tarefa_reavaliacao_app: {
        Args: { _aluno_id: string; _data_ultima: string }
        Returns: string
      }
      fn_current_aluno_id: { Args: Record<PropertyKey, never>; Returns: string }
      fn_definir_sigla_categoria: {
        Args: { p_categoria: string; p_grupo: string; p_sigla: string }
        Returns: number
      }
      fn_desafio_atualizar_progresso: {
        Args: { p_desafio_id: string }
        Returns: Json
      }
      fn_desafio_calcular_progresso:
        | { Args: { p_desafio_id: string }; Returns: number }
        | {
            Args: { p_aluno_id: string; p_desafio_id: string }
            Returns: number
          }
      fn_desativar_planos_vencidos: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_desfazer_conciliacao_saida: {
        Args: { p_movimento_id: string }
        Returns: undefined
      }
      fn_detect_evasao: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_dias_uteis_entre: {
        Args: { p_ate: string; p_de: string }
        Returns: number
      }
      fn_distancia_metros: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      fn_editar_venda_dados: {
        Args: {
          p_catalogo_id: string
          p_data_venda: string
          p_motivo: string
          p_valor: number
          p_venda_id: string
        }
        Returns: undefined
      }
      fn_eq_avisar: {
        Args: {
          p_acao: string
          p_ate: string
          p_avisar: boolean
          p_cancelados: string[]
          p_criados: string[]
          p_evento: string
          p_fim: string
          p_ini: string
          p_ini_antes: string
          p_local: string
          p_regra: string
          p_remarcados: string[]
          p_removidos: string[]
          p_tipo_id: string
          p_titulo: string
        }
        Returns: string
      }
      fn_eq_aviso_texto: {
        Args: {
          p_ate: string
          p_fim: string
          p_ini: string
          p_ini_antes: string
          p_nome_tipo: string
          p_regra: string
          p_tipo: string
        }
        Returns: string
      }
      fn_eq_aviso_urgente: {
        Args: {
          p_agora: string
          p_fim: string
          p_ini: string
          p_ini_antes: string
        }
        Returns: boolean
      }
      fn_eq_evento_criar_interno: {
        Args: {
          p_ate: string
          p_avisar_push: boolean
          p_fim: string
          p_incluir_lembrete: boolean
          p_inicio: string
          p_local: string
          p_participantes: string[]
          p_pauta: string
          p_repetir: string
          p_tipo_id: string
          p_titulo: string
        }
        Returns: string
      }
      fn_eq_exigir_gestor: { Args: Record<PropertyKey, never>; Returns: string }
      fn_eq_fmt_dia: { Args: { p: string }; Returns: string }
      fn_eq_fmt_hora: { Args: { p: string }; Returns: string }
      fn_eq_fmt_serie: {
        Args: {
          p_a_partir: boolean
          p_ate: string
          p_ini: string
          p_regra: string
        }
        Returns: string
      }
      fn_eq_gestor: { Args: { p_uid: string }; Returns: boolean }
      fn_eq_itens_do_usuario:
        | {
            Args: {
              p_fim: string
              p_incluir_cancelados: boolean
              p_incluir_grade: boolean
              p_inicio: string
              p_user: string
            }
            Returns: {
              aluno_nome: string
              atualizado_em: string
              consultor_id: string
              cor: string
              fim: string
              grade: boolean
              id: string
              inicio: string
              local: string
              meu: boolean
              origem: string
              participantes: string[]
              profissional_id: string
              recovery: boolean
              status: string
              tipo: string
              titulo: string
            }[]
          }
        | {
            Args: {
              p_equipe_toda: boolean
              p_fim: string
              p_incluir_cancelados: boolean
              p_incluir_grade: boolean
              p_inicio: string
              p_user: string
            }
            Returns: {
              aluno_nome: string
              atualizado_em: string
              consultor_id: string
              cor: string
              fim: string
              grade: boolean
              id: string
              inicio: string
              local: string
              meu: boolean
              origem: string
              participantes: string[]
              profissional_id: string
              recovery: boolean
              status: string
              tipo: string
              titulo: string
            }[]
          }
      fn_eq_notas_abertas: { Args: { p_evento: string }; Returns: boolean }
      fn_eq_ocorrencias: {
        Args: { p_ate: string; p_inicio: string; p_repetir: string }
        Returns: string[]
      }
      fn_eq_participa: {
        Args: { p_evento: string; p_uid: string }
        Returns: boolean
      }
      fn_eq_pode_ver: {
        Args: { p_evento: string; p_uid: string }
        Returns: boolean
      }
      fn_eq_validar_participantes: {
        Args: { p_participantes: string[] }
        Returns: string[]
      }
      fn_equipe_adesao_app_aluno: {
        Args: { p_professor_id?: string }
        Returns: {
          aluno_id: string
          app_instalado: boolean
          nome: string
          origem: string
          plataforma_app: string
          primeiro_acesso_app_em: string
          telefone: string
          ultimo_acesso_app_em: string
          ultimo_acesso_navegador_em: string
        }[]
      }
      fn_equipe_calendario_admin: {
        Args: { p_acao: string; p_user?: string }
        Returns: Json
      }
      fn_equipe_calendario_feed: { Args: { p_token: string }; Returns: Json }
      fn_equipe_calendario_link: { Args: { p_acao?: string }; Returns: Json }
      fn_equipe_combinado_criar_tarefa: {
        Args: { p_combinado: string }
        Returns: string
      }
      fn_equipe_conversas_anteriores: {
        Args: { p_evento: string }
        Returns: {
          id: string
          inicio: string
          status: string
          tem_notas: boolean
          tipo: string
          titulo: string
        }[]
      }
      fn_equipe_definir_nascimento: {
        Args: { p_data: string; p_user_id: string }
        Returns: undefined
      }
      fn_equipe_evento_conflitos: {
        Args: {
          p_fim: string
          p_ignorar_evento?: string
          p_inicio: string
          p_participantes: string[]
        }
        Returns: {
          fim: string
          inicio: string
          origem: string
          titulo: string
          user_id: string
        }[]
      }
      fn_equipe_evento_criar: {
        Args: {
          p_ate?: string
          p_avisar_push?: boolean
          p_fim: string
          p_incluir_lembrete?: boolean
          p_inicio: string
          p_local: string
          p_participantes: string[]
          p_pauta: string
          p_repetir?: string
          p_tipo_id: string
          p_titulo: string
        }
        Returns: string
      }
      fn_equipe_evento_editar: {
        Args: {
          p_ate?: string
          p_avisar_push?: boolean
          p_escopo: string
          p_fim: string
          p_id: string
          p_incluir_lembrete?: boolean
          p_inicio: string
          p_local: string
          p_participantes: string[]
          p_pauta: string
          p_repetir?: string
          p_tipo_id: string
          p_titulo: string
        }
        Returns: string
      }
      fn_equipe_evento_status: {
        Args: { p_escopo?: string; p_id: string; p_status: string }
        Returns: number
      }
      fn_equipe_garantir_cadastro: {
        Args: { p_user_id: string }
        Returns: string
      }
      fn_equipe_lembrete_dia: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_equipe_pessoas_ativas: {
        Args: Record<PropertyKey, never>
        Returns: {
          full_name: string
          papeis: string[]
          user_id: string
        }[]
      }
      fn_estoque_movimentar: {
        Args: {
          p_motivo: string
          p_pedido_id?: string
          p_quantidade: number
          p_tipo: string
          p_variante_id: string
        }
        Returns: number
      }
      fn_estorno_cancelar_reserva: {
        Args: { _pagamento_id: string }
        Returns: undefined
      }
      fn_estorno_confirmar: {
        Args: {
          _authorization_code: string
          _motivo: string
          _nsu: string
          _pagamento_id: string
          _raw: Json
          _return_code: string
          _return_message: string
          _user_id: string
        }
        Returns: Json
      }
      fn_estorno_pix_site_reservar: {
        Args: {
          _cobranca_id: string
          _idempotency_key: string
          _user_id: string
        }
        Returns: Json
      }
      fn_estorno_pix_site_resultado: {
        Args: {
          _e2e: string
          _estorno_id: string
          _motivo: string
          _retorno: Json
          _status: string
          _user_id: string
        }
        Returns: Json
      }
      fn_estorno_pix_venda_reservar: {
        Args: { _idempotency_key: string; _user_id: string; _venda_id: string }
        Returns: Json
      }
      fn_estorno_pix_venda_resultado: {
        Args: {
          _e2e: string
          _estorno_id: string
          _motivo: string
          _retorno: Json
          _status: string
          _user_id: string
        }
        Returns: Json
      }
      fn_estorno_reservar: {
        Args: {
          _cobranca_id: string
          _idempotency_key: string
          _user_id: string
          _valor: number
        }
        Returns: Json
      }
      fn_excluir_horario_fixo: {
        Args: { p_horario_fixo_id: string }
        Returns: Json
      }
      fn_facial_agente_heartbeat: {
        Args: { p_detalhe?: Json; p_porta_ok: boolean; p_versao: string }
        Returns: Json
      }
      fn_facial_app_aluno_habilitado: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_facial_config_app_aluno: {
        Args: { p_habilitado: boolean }
        Returns: boolean
      }
      fn_facial_fila_concluir: {
        Args: { p_erro?: string; p_id: string; p_ok: boolean }
        Returns: Json
      }
      fn_facial_fila_reservar: { Args: { p_max?: number }; Returns: Json }
      fn_facial_importar_aluno: {
        Args: { p_device_user_id: number }
        Returns: string
      }
      fn_facial_importar_gravar: {
        Args: {
          p_ausente?: boolean
          p_device_user_id: number
          p_foto_path: string
        }
        Returns: Json
      }
      fn_facial_importar_listar: { Args: { p_max?: number }; Returns: Json }
      fn_facial_link_aceitar: {
        Args: {
          p_cpf: string
          p_ip: string
          p_nome: string
          p_parentesco: string
          p_texto: string
          p_token: string
          p_ua: string
          p_versao: string
        }
        Returns: Json
      }
      fn_facial_link_cancelar: {
        Args: { p_aluno_id: string }
        Returns: undefined
      }
      fn_facial_link_consultar: { Args: { p_token: string }; Returns: Json }
      fn_facial_link_criar: { Args: { p_aluno_id: string }; Returns: Json }
      fn_facial_link_status: { Args: { p_aluno_id: string }; Returns: Json }
      fn_facial_pode_agir: { Args: { p_aluno_id: string }; Returns: boolean }
      fn_facial_registrar_consentimento: {
        Args: {
          p_aluno_id: string
          p_responsavel_nome?: string
          p_texto_termo: string
          p_tipo: string
          p_versao_termo: string
        }
        Returns: string
      }
      fn_facial_registrar_passagem: {
        Args: {
          p_bruto?: Json
          p_device_user_id: number
          p_evento_em: string
          p_simular?: boolean
          p_sucesso: boolean
        }
        Returns: Json
      }
      fn_facial_revogar: { Args: { p_aluno_id: string }; Returns: string }
      fn_facial_solicitar: {
        Args: {
          p_acao: string
          p_aluno_id: string
          p_apagar_foto?: boolean
          p_foto_path?: string
        }
        Returns: string
      }
      fn_facial_verificar_agente: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_feriados_nacionais: {
        Args: { p_fim: string; p_ini: string }
        Returns: string[]
      }
      fn_festa_confirmar: {
        Args: {
          p_acompanhantes: Json
          p_email: string
          p_nome: string
          p_total_pessoas: number
          p_vinculo: string
          p_whatsapp: string
        }
        Returns: string
      }
      fn_festa_fotos_interacoes: {
        Args: { _visitante?: string }
        Returns: Json
      }
      fn_festa_gestao: { Args: { _uid: string }; Returns: boolean }
      fn_festa_total_confirmados: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_festa_total_desconto: {
        Args: {
          p_acompanhantes: number
          p_desconto_pessoa: number
          p_isento: boolean
        }
        Returns: number
      }
      fn_festa_total_novo: {
        Args: { p_acompanhantes: number; p_isento?: boolean }
        Returns: number
      }
      fn_festa_voucher_criar: {
        Args: {
          p_codigo: string
          p_desconto_centavos: number
          p_descricao: string
        }
        Returns: string
      }
      fn_fila_espera_encerrar_expiradas: {
        Args: { p_aluno_id?: string }
        Returns: number
      }
      fn_fila_espera_entrar_servico: {
        Args: { p_agenda_servico_id: string; p_data: string }
        Returns: Json
      }
      fn_fila_espera_entrar_treino: {
        Args: { p_data: string; p_slot_id: string }
        Returns: Json
      }
      fn_fila_espera_notificar_vaga: {
        Args: {
          p_data: string
          p_horario_inicio: string
          p_liberacao_id: string
          p_profissional_id: string
          p_slot_id: string
          p_tipo: string
        }
        Returns: number
      }
      fn_fila_espera_sair: { Args: { p_fila_id: string }; Returns: Json }
      fn_fin_eh_dia_util: { Args: { p_data: string }; Returns: boolean }
      fn_fin_proximo_dia_util: { Args: { p_data: string }; Returns: string }
      fn_fin_somar_dias_uteis: {
        Args: { p_data: string; p_dias: number }
        Returns: string
      }
      fn_forca_comparativo: {
        Args: {
          p_idade: number
          p_movimento: string
          p_sexo: string
          p_valor_kgf: number
        }
        Returns: {
          fortem_disponivel: boolean
          fortem_n: number
          fortem_percentil: number
          kinology_media_kgf: number
          kinology_pct: number
        }[]
      }
      fn_fotos_lead_contar: {
        Args: {
          p_buscas: number
          p_encontradas: number
          p_enviadas: number
          p_lead: string
        }
        Returns: undefined
      }
      fn_fotos_lead_registrar: {
        Args: {
          p_biometria: boolean
          p_email: string
          p_evento: string
          p_nome: string
          p_publicacao: boolean
          p_whatsapp: string
        }
        Returns: string
      }
      fn_fotos_limite: {
        Args: {
          p_acao: string
          p_chaves: string[]
          p_limites: number[]
          p_ref?: string
        }
        Returns: Json
      }
      fn_fotos_limite_concluir: { Args: { p_ref: string }; Returns: undefined }
      fn_fotos_pode_gerir: { Args: { _uid?: string }; Returns: boolean }
      fn_fotos_pode_moderar: { Args: { _uid?: string }; Returns: boolean }
      fn_fotos_rate_limit: {
        Args: { p_acao: string; p_ip_hash: string; p_limite: number }
        Returns: boolean
      }
      fn_gerar_comissao: {
        Args: {
          _aluno: string
          _descricao: string
          _origem_id: string
          _origem_tabela: string
          _profissional: string
          _tipo: Database["public"]["Enums"]["comissao_tipo"]
        }
        Returns: string
      }
      fn_gerar_tarefas_pos_experimental: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_gerar_tarefas_relatorio_tecnico: {
        Args: { _data?: string }
        Returns: number
      }
      fn_get_or_create_ficha_equipe: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fn_get_or_create_ficha_equipe_de: {
        Args: { _user_id: string }
        Returns: string
      }
      fn_golive_2027_ativar: { Args: { p_data_inicio: string }; Returns: Json }
      fn_golive_2027_reverter: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_golive_2027_snapshot: { Args: { p_rotulo: string }; Returns: number }
      fn_historico_horario_treino: {
        Args: { p_data: string; p_slot_id: string }
        Returns: Json
      }
      fn_ignorar_saida: {
        Args: { p_motivo: string; p_movimento_id: string }
        Returns: undefined
      }
      fn_indicacao_aluno_ativo: {
        Args: { p_aluno_id: string }
        Returns: boolean
      }
      fn_indicacao_buscar_indicador: {
        Args: { p_termo: string }
        Returns: {
          aluno_id: string
          ativo: boolean
          nome: string
        }[]
      }
      fn_indicacao_converter: { Args: { p_venda_id: string }; Returns: Json }
      fn_indicacao_corrigir_indicador: {
        Args: { p_id: string; p_padrinho_id: string }
        Returns: Json
      }
      fn_indicacao_estornar_pontos: {
        Args: { p_acao: string; p_aluno_id: string; p_indicacao_id: string }
        Returns: number
      }
      fn_indicacao_gerar_codigo: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fn_indicacao_minhas: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_indicacao_recusar: {
        Args: { p_id: string; p_motivo: string }
        Returns: Json
      }
      fn_indicacao_registrar: {
        Args: {
          p_codigo?: string
          p_indicado_id: string
          p_origem?: string
          p_padrinho_id?: string
        }
        Returns: Json
      }
      fn_indicacao_reverter: { Args: { p_venda_id: string }; Returns: Json }
      fn_indicacao_reverter_admin: { Args: { p_id: string }; Returns: Json }
      fn_indicacao_vincular_antiga: {
        Args: { p_indicado_id: string; p_padrinho_id: string }
        Returns: Json
      }
      fn_indicacoes_expirar: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_indicacoes_lista: {
        Args: {
          p_ate?: string
          p_de?: string
          p_indicado?: string
          p_padrinho?: string
          p_status?: string
        }
        Returns: {
          convertido_em: string
          criada_em: string
          expira_em: string
          id: string
          indicado_id: string
          indicado_nome: string
          indicado_status: string
          motivo_recusa: string
          origem: string
          padrinho_ativo: boolean
          padrinho_id: string
          padrinho_nome: string
          pontos_indicado: number
          pontos_pagos: number
          sem_pontos_motivo: string
          status: string
          venda_id: string
        }[]
      }
      fn_indicacoes_resumo: {
        Args: { p_ate: string; p_de: string }
        Returns: Json
      }
      fn_indicacoes_sem_indicador: {
        Args: Record<PropertyKey, never>
        Returns: {
          aluno_id: string
          created_at: string
          nome: string
          status: string
        }[]
      }
      fn_inserir_inscricao_prova: {
        Args: {
          p_aceite_inscricao: boolean
          p_aceite_termo_aptidao: boolean
          p_aluno_id: string
          p_bairro: string
          p_camiseta_mipoa: string
          p_camiseta_nb: string
          p_cep: string
          p_cidade: string
          p_como_soube: string
          p_complemento: string
          p_cpf: string
          p_data_nascimento: string
          p_email: string
          p_local_nascimento: string
          p_logradouro: string
          p_marca_tenis: string
          p_nome: string
          p_numero: string
          p_participou_mipoa_2026: boolean
          p_participou_nb_2026: boolean
          p_pedido_resumo: Json
          p_provas: Json
          p_ritmo_corrida: string
          p_rota: string
          p_sobrenome: string
          p_telefone: string
          p_uf: string
        }
        Returns: string
      }
      fn_is_agregadora: { Args: { _tipo: string }; Returns: boolean }
      fn_is_auto_renew_plan: { Args: { _tipo: string }; Returns: boolean }
      fn_lgpd_anonimizar_titular: {
        Args: { p_aluno_id: string }
        Returns: Json
      }
      fn_lgpd_relatorio_titular: { Args: { p_aluno_id: string }; Returns: Json }
      fn_listar_equipe_fichas: {
        Args: Record<PropertyKey, never>
        Returns: {
          nome: string
          user_id: string
        }[]
      }
      fn_listar_profissionais: {
        Args: Record<PropertyKey, never>
        Returns: {
          full_name: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }[]
      }
      fn_local_mais_proximo: {
        Args: { _lat: number; _lng: number }
        Returns: {
          dentro_raio: boolean
          distancia_m: number
          local_id: string
          nome: string
        }[]
      }
      fn_loja_criar_pedido: { Args: { p_payload: Json }; Returns: Json }
      fn_loja_desfazer_entrega: { Args: { p_item_id: string }; Returns: Json }
      fn_loja_encomendado_pendente: {
        Args: { p_variante_id: string }
        Returns: number
      }
      fn_loja_entregar_item: {
        Args: { p_item_id: string; p_variante_entregue_id?: string }
        Returns: Json
      }
      fn_loja_estoque_disponivel: {
        Args: { p_produto_ids?: string[] }
        Returns: {
          disponivel: number
          encomendado_pendente: number
          estoque_fisico: number
          produto_id: string
          variante_id: string
        }[]
      }
      fn_loja_excluir_pedido: { Args: { p_pedido_id: string }; Returns: Json }
      fn_loja_item_eh_encomenda: {
        Args: { p_pedido_id: string; p_variante_id: string }
        Returns: boolean
      }
      fn_loja_reverter_reserva: {
        Args: { p_pedido_id: string }
        Returns: undefined
      }
      fn_loja_validar_cupom: {
        Args: { p_codigo: string; p_subtotal: number }
        Returns: Json
      }
      fn_loja_venda_balcao: { Args: { p_payload: Json }; Returns: Json }
      fn_loja_vincular_aluno: { Args: { p_pedido_id: string }; Returns: string }
      fn_lookup_aluno_por_cpf_hash: {
        Args: { p_cpf_hash: string }
        Returns: Json
      }
      fn_manual_primeiro_ciclo_liquidar: {
        Args: { p_pagamento_id: string; p_resultado?: Json; p_venda_id: string }
        Returns: Json
      }
      fn_manual_primeiro_ciclo_reservar: {
        Args: {
          p_aluno_id?: string
          p_cartao_id?: string
          p_chave: string
          p_kind?: string
          p_venda_id: string
        }
        Returns: Json
      }
      fn_marcar_parcelas_vencidas: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_mensalidade_manual_cobravel: {
        Args: { p_id: string }
        Returns: boolean
      }
      fn_mensalidade_manual_gerar: {
        Args: { p_venda_id: string }
        Returns: Json
      }
      fn_mensalidade_manual_proximo: {
        Args: { p_venda_origem: string }
        Returns: string
      }
      fn_migrar_exercicio_categoria: {
        Args: {
          p_categoria_destino: string
          p_categoria_origem: string
          p_grupo_destino: string
          p_grupo_origem: string
          p_sub_destino: string
          p_sub_origem: string
        }
        Returns: number
      }
      fn_mobilidade_referencia_resumo: {
        Args: Record<PropertyKey, never>
        Returns: {
          desvio: number
          faixa: string
          media: number
          metrica: string
          n: number
          sexo: string
        }[]
      }
      fn_move_pipeline: {
        Args: {
          _aluno_id: string
          _moved_by?: string
          _notes?: string
          _source?: Database["public"]["Enums"]["pipeline_movement_source"]
          _to_stage_name: string
        }
        Returns: string
      }
      fn_mover_categoria_para_grupo: {
        Args: {
          p_categoria: string
          p_grupo_destino: string
          p_grupo_origem: string
        }
        Returns: number
      }
      fn_mover_grupo_como_categoria: {
        Args: { p_grupo_destino: string; p_grupo_origem: string }
        Returns: number
      }
      fn_mover_sub_para_categoria: {
        Args: {
          p_categoria_destino: string
          p_categoria_origem: string
          p_grupo_destino: string
          p_grupo_origem: string
          p_sub: string
        }
        Returns: number
      }
      fn_msg_destinatarios: {
        Args: { p_filtro: Json; p_selecao: Json }
        Returns: {
          aluno_id: string
          duplicado: boolean
          nome: string
          status: string
          telefone_norm: string
        }[]
      }
      fn_msg_norm_tel: { Args: { p: string }; Returns: string }
      fn_msg_publico: {
        Args: {
          p_busca: string
          p_canal: string
          p_desde_ate?: string
          p_desde_de?: string
          p_excl_confirmados: boolean
          p_excl_sem_contato: boolean
          p_limit?: number
          p_offset?: number
          p_status: string[]
        }
        Returns: Json
      }
      fn_msg_reservar_lote: {
        Args: { p_campanha: string; p_limite: number }
        Returns: {
          aluno_id: string
          campanha_id: string
          canal: string
          criado_em: string
          enviado_em: string | null
          erro: string | null
          id: string
          nome: string | null
          reservado_em: string | null
          status: string
          telefone_norm: string | null
          wa_message_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "msg_campanha_destinatarios"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      fn_msg_revalidar: {
        Args: { p_aluno: string; p_tel: string }
        Returns: string
      }
      fn_notificar_criar_notificacao: {
        Args: {
          p_aluno_id?: string
          p_categoria: Database["public"]["Enums"]["notif_categoria"]
          p_descricao: string
          p_destinatarios?: string[]
          p_prazo?: string
          p_prioridade: Database["public"]["Enums"]["notif_prioridade"]
          p_reuniao_data?: string
          p_reuniao_local?: string
          p_tipo: Database["public"]["Enums"]["notif_tipo"]
          p_titulo: string
        }
        Returns: string
      }
      fn_notificar_expandir_destinatarios: {
        Args: { p_grupos: Json }
        Returns: string[]
      }
      fn_notificar_listar_profissionais: {
        Args: Record<PropertyKey, never>
        Returns: {
          full_name: string
          roles: string[]
          specialty: string
          user_id: string
        }[]
      }
      fn_parceiro_login: {
        Args: { p_email: string; p_senha: string }
        Returns: Json
      }
      fn_parceiro_set_senha: {
        Args: { p_parceiro_id: string; p_senha: string }
        Returns: undefined
      }
      fn_pascoa: { Args: { p_ano: number }; Returns: string }
      fn_pipeline_relatorio: {
        Args: { p_ate: string; p_desde: string; p_funnel_id: string }
        Returns: Json
      }
      fn_pix_aut_avisar_equipe: {
        Args: {
          p_aluno: string
          p_descricao: string
          p_prioridade: string
          p_titulo: string
        }
        Returns: undefined
      }
      fn_pix_aut_ciclo_enviado: {
        Args: { p_ciclo: string; p_raw: Json; p_status_inter: string }
        Returns: Json
      }
      fn_pix_aut_ciclo_evento: {
        Args: {
          p_motivo: string
          p_status: string
          p_txid: string
          p_valor: number
        }
        Returns: Json
      }
      fn_pix_aut_ciclo_falha: {
        Args: { p_ciclo: string; p_erro: string }
        Returns: Json
      }
      fn_pix_aut_ciclo_incerto: {
        Args: { p_ciclo: string; p_erro: string }
        Returns: undefined
      }
      fn_pix_aut_ciclo_janela_perdida: {
        Args: { p_grupo: string; p_motivo: string; p_venc: string }
        Returns: Json
      }
      fn_pix_aut_ciclo_reservar: {
        Args: {
          p_grupo: string
          p_hoje: string
          p_txid: string
          p_venc: string
        }
        Returns: Json
      }
      fn_pix_aut_ciclo_simular: {
        Args: { p_grupo: string; p_venc: string }
        Returns: Json
      }
      fn_pix_aut_ciclo_soltar: { Args: { p_ciclo: string }; Returns: undefined }
      fn_pix_aut_ciclos_devidos: { Args: { p_hoje: string }; Returns: Json }
      fn_pix_aut_composicao: {
        Args: { p_grupo: string; p_venc: string }
        Returns: Json
      }
      fn_pix_aut_eh_service: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_pix_aut_grupo_cancelar: {
        Args: { p_grupo: string; p_motivo: string }
        Returns: Json
      }
      fn_pix_aut_grupo_criar: {
        Args: { p_aluno: string; p_itens: Json; p_teto: number }
        Returns: Json
      }
      fn_pix_aut_grupo_encerrar_interno: {
        Args: { p_grupo: string; p_motivo: string; p_status: string }
        Returns: undefined
      }
      fn_pix_aut_grupo_registrar_rec: {
        Args: {
          p_codigo: number
          p_expira: string
          p_grupo: string
          p_rec: string
        }
        Returns: Json
      }
      fn_pix_aut_grupo_reservar_codigo: {
        Args: { p_grupo: string }
        Returns: Json
      }
      fn_pix_aut_hoje: { Args: Record<PropertyKey, never>; Returns: string }
      fn_pix_aut_item_vencimento: {
        Args: { p_id: string; p_tipo: string }
        Returns: string
      }
      fn_pix_aut_itens_disponiveis: { Args: { p_aluno: string }; Returns: Json }
      fn_pix_aut_liberar_reserva: {
        Args: { p_id: string; p_motivo: string; p_tabela: string }
        Returns: Json
      }
      fn_pix_aut_migrar_itens: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_pix_aut_modo_grupo: {
        Args: { p_grupo: string; p_hoje: string }
        Returns: string
      }
      fn_pix_aut_planos_antecipar: { Args: { p_hoje: string }; Returns: Json }
      fn_pix_aut_preparar_renovacao: {
        Args: { p_hoje: string; p_plano: string }
        Returns: Json
      }
      fn_pix_aut_primeira_ativar: {
        Args: { p_copia: string; p_expira: string; p_id: string; p_raw: Json }
        Returns: Json
      }
      fn_pix_aut_primeira_composicao: {
        Args: { p_grupo: string; p_hoje: string }
        Returns: Json
      }
      fn_pix_aut_primeira_evento: {
        Args: {
          p_e2e: string
          p_horario: string
          p_txid: string
          p_valor: number
        }
        Returns: Json
      }
      fn_pix_aut_primeira_expirar: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_pix_aut_primeira_falha: {
        Args: { p_erro: string; p_id: string }
        Returns: Json
      }
      fn_pix_aut_primeira_previa: { Args: { p_grupo: string }; Returns: Json }
      fn_pix_aut_primeira_reservar: {
        Args: { p_grupo: string; p_txid: string; p_usuario: string }
        Returns: Json
      }
      fn_pix_aut_primeira_soltar: { Args: { p_id: string }; Returns: undefined }
      fn_pix_aut_proximo_venc: { Args: { p_grupo: string }; Returns: string }
      fn_pix_aut_rec_status: {
        Args: { p_id_rec: string; p_status: string }
        Returns: Json
      }
      fn_pix_aut_renovacoes_diario: { Args: { p_hoje: string }; Returns: Json }
      fn_pix_aut_venda_reservada: {
        Args: { p_venda: string }
        Returns: boolean
      }
      fn_pix_automatico_2027_aviso: {
        Args: { p_id_rec: string; p_status: string }
        Returns: Json
      }
      fn_pix_automatico_2027_estado: {
        Args: { p_proposta: string }
        Returns: Json
      }
      fn_pix_automatico_2027_falhou: {
        Args: { p_desconhecido: boolean; p_proposta: string }
        Returns: undefined
      }
      fn_pix_automatico_2027_liberado: {
        Args: { p_proposta: string }
        Returns: boolean
      }
      fn_pix_automatico_2027_marcar: {
        Args: { p_proposta: string }
        Returns: Json
      }
      fn_pix_automatico_2027_registrar: {
        Args: {
          p_data_inicio: string
          p_expira: string
          p_id_rec: string
          p_proposta: string
          p_raw: Json
          p_valor_minimo: number
        }
        Returns: Json
      }
      fn_pix_automatico_2027_reservar: {
        Args: { p_proposta: string }
        Returns: Json
      }
      fn_plano_principal_ativo: {
        Args: { p_aluno_id: string }
        Returns: {
          aluno_id: string
          atividade: string
          ativo: boolean
          cartao_token_id: string | null
          catalogo_id: string | null
          created_at: string
          data_fim: string | null
          data_inicio: string
          desconto_recorrente: number
          duracao_meses: number
          forma_pagamento_padrao: string | null
          id: string
          observacoes: string | null
          parcelas_padrao: number
          plano_codigo: string | null
          proxima_renovacao: string | null
          renovacao_automatica: boolean
          servicos: string[] | null
          tipo: string
          updated_at: string
          valor: number | null
        }
        SetofOptions: {
          from: "*"
          to: "planos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_plano_renovar_antecipado: {
        Args: { _plano_id: string }
        Returns: Json
      }
      fn_planos_codigo_validar: {
        Args: { p_hash: string; p_id: string }
        Returns: Json
      }
      fn_planos_dados_verificados: { Args: { p_id: string }; Returns: Json }
      fn_planos_divergencia_alertar: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_planos_divergencia_contrato: {
        Args: Record<PropertyKey, never>
        Returns: {
          aluno_id: string
          aluno_nome: string
          contrato_data_fim: string
          contrato_id: string
          motivo: string
          plano_data_fim: string
          plano_id: string
          tipo: string
        }[]
      }
      fn_planos_email_reservar: {
        Args: { p_evento: string; p_proposta_id: string }
        Returns: Json
      }
      fn_planos_email_resultado: {
        Args: { p_enviado: boolean; p_envio_id: string; p_erro?: string }
        Returns: undefined
      }
      fn_planos_identificar: { Args: { p: Json }; Returns: Json }
      fn_planos_identificar_telefone: {
        Args: { p_telefone: string }
        Returns: Json
      }
      fn_planos_limite: {
        Args: { p_chave: string; p_limite: number }
        Returns: boolean
      }
      fn_planos_normalizar_telefone: { Args: { t: string }; Returns: string }
      fn_planos_publico_2027: { Args: { p_previa?: boolean }; Returns: Json }
      fn_planos_resolver: {
        Args: { p_tipo: string; p_valor: string }
        Returns: string
      }
      fn_planos_verificacao_admin: {
        Args: { p_cpf: string; p_user_id: string }
        Returns: string
      }
      fn_ponto_ajustar_jornada: {
        Args: {
          _campo: string
          _jornada_id: string
          _motivo: string
          _novo_valor: string
        }
        Returns: Json
      }
      fn_ponto_alertas_diarios: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_ponto_aprovar_fechamento: {
        Args: { _fechamento_id: string }
        Returns: Json
      }
      fn_ponto_banco_resumo: {
        Args: { _mes: string; _user_id: string }
        Returns: Json
      }
      fn_ponto_banco_saldo: {
        Args: { _ate?: string; _user_id: string }
        Returns: number
      }
      fn_ponto_calcular_divergencias: {
        Args: { _jornada_id: string }
        Returns: undefined
      }
      fn_ponto_calcular_fechamento: {
        Args: { _mes: string; _user_id: string }
        Returns: Json
      }
      fn_ponto_consolidar_banco: {
        Args: { _jornada_id: string }
        Returns: undefined
      }
      fn_ponto_criar_jornada_manual: {
        Args: { _data: string; _motivo: string; _user_id: string }
        Returns: string
      }
      fn_ponto_dashboard_coordenador: {
        Args: { _data?: string }
        Returns: Json
      }
      fn_ponto_dashboard_periodo: {
        Args: { p_fim?: string; p_inicio?: string }
        Returns: Json
      }
      fn_ponto_dia_ausencia: {
        Args: { _data: string; _user_id: string }
        Returns: string
      }
      fn_ponto_estado_atual: { Args: { _user_id?: string }; Returns: Json }
      fn_ponto_gerar_fechamentos_mes: { Args: { _mes: string }; Returns: Json }
      fn_ponto_janelas_dia: {
        Args: { _data: string; _usuario: string }
        Returns: {
          tempo_estabelecimento_min: number
          tempo_ocioso_min: number
          tempo_trabalhado_min: number
        }[]
      }
      fn_ponto_marcar_jornada_partida: {
        Args: { _jornada_id: string; _motivo: string; _valor: boolean }
        Returns: Json
      }
      fn_ponto_registrar: {
        Args: {
          _dispositivo?: string
          _lat?: number
          _lng?: number
          _observacao?: string
          _tipo: Database["public"]["Enums"]["ponto_evento_tipo"]
        }
        Returns: Json
      }
      fn_portal_avaliacao_agendar: {
        Args: { p_agenda_servico_id: string; p_data: string }
        Returns: Json
      }
      fn_portal_avaliacao_categoria_plano: {
        Args: { p_atividade?: string; p_plano_codigo?: string; p_tipo: string }
        Returns: string
      }
      fn_portal_avaliacao_comprar: {
        Args: {
          p_agenda_servico_id: string
          p_data: string
          p_parcelas?: number
        }
        Returns: Json
      }
      fn_portal_avaliacao_horarios: {
        Args: Record<PropertyKey, never>
        Returns: {
          agenda_id: string
          data_especifica: string
          horario_fim: string
          horario_inicio: string
          local: string
          profissional_id: string
        }[]
      }
      fn_portal_avaliacao_precos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_portal_avaliacao_resumo: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_portal_avaliacao_sem_horario: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_portal_calendario: { Args: { p_acao?: string }; Returns: Json }
      fn_portal_link_aluno: { Args: Record<PropertyKey, never>; Returns: Json }
      fn_portal_ocupacao_servicos: {
        Args: {
          p_data_fim: string
          p_data_inicio: string
          p_profissional_ids: string[]
        }
        Returns: {
          data_especifica: string
          horario_inicio: string
          profissional_id: string
        }[]
      }
      fn_portal_ocupacao_treinos: {
        Args: { p_data: string }
        Returns: {
          ocupadas: number
          slot_id: string
        }[]
      }
      fn_portal_push_avisos: {
        Args: { p_hoje?: string }
        Returns: {
          aluno_id: string
          anos: number
          data_referencia: string
          gatilho: string
          plano_tipo: string
          referencia: string
          saldo: number
          url: string
          valor: number
        }[]
      }
      fn_portal_push_avisos_fase2: {
        Args: { p_hoje?: string }
        Returns: {
          aluno_id: string
          anos: number
          data_referencia: string
          dias: number
          documentos: number
          gatilho: string
          nome: string
          plano_tipo: string
          referencia: string
          saldo: number
          url: string
          valor: number
        }[]
      }
      fn_portal_recovery_avulso_link: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_portal_recovery_avulso_preco: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_portal_registrar_acesso_app: {
        Args: { p_modo: string; p_plataforma: string }
        Returns: boolean
      }
      fn_portal_treino_livre: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_portal_vincular_por_email: { Args: { _uid: string }; Returns: Json }
      fn_preco_servico_rescisao: {
        Args: { p_tipo_servico: string }
        Returns: number
      }
      fn_presencas_auto: {
        Args: { p_data: string; p_obs: string }
        Returns: number
      }
      fn_presencas_auto_21h: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_previsibilidade_dia_a_dia: {
        Args: { p_fim: string; p_inicio: string }
        Returns: {
          dia: string
          dia_util: boolean
          previsto_bruto: number
          previsto_liquido: number
          realizado_bruto: number
        }[]
      }
      fn_previsibilidade_kpis: {
        Args: Record<PropertyKey, never>
        Returns: {
          em_atraso_bruto: number
          em_atraso_qtd: number
          mes_atual_bruto: number
          mes_atual_liquido: number
          proximos_30_liquido: number
          proximos_60_liquido: number
          proximos_90_liquido: number
        }[]
      }
      fn_previsibilidade_projecao: {
        Args: Record<PropertyKey, never>
        Returns: {
          media_vendas_novas: number
          mes: string
          renovacao_liquido: number
          taxa_cartao: number
          taxa_renovacao: number
          vendas_novas_liquido: number
        }[]
      }
      fn_previsibilidade_resumo_mensal: {
        Args: Record<PropertyKey, never>
        Returns: {
          mes: string
          origem: string
          qtd: number
          total_bruto: number
          total_liquido: number
        }[]
      }
      fn_processar_comissao_carteira: {
        Args: { _ref?: string }
        Returns: number
      }
      fn_processar_horarios_fixos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_promo10_admin_recalcular: {
        Args: { p_hoje?: string; p_interesse_id: string }
        Returns: Json
      }
      fn_promo10_ciclo: {
        Args: {
          p_data_fim: string
          p_data_inicio: string
          p_degraus: number
          p_hoje: string
          p_valor_mes: number
        }
        Returns: Json
      }
      fn_promo10_codigo_validar: {
        Args: { p_hash: string; p_id: string; p_token_hash: string }
        Returns: Json
      }
      fn_promo10_desconto_ex_aluno: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fn_promo10_ofertas: {
        Args: { p_aluno_id: string; p_hoje?: string }
        Returns: Json
      }
      fn_promo10_portal: {
        Args: { p_codigo?: string; p_user_id: string }
        Returns: Json
      }
      fn_promo10_registrar_interesse: {
        Args: {
          p_chave: string
          p_hoje?: string
          p_tipo: string
          p_token_hash: string
        }
        Returns: Json
      }
      fn_promover_categoria_para_grupo: {
        Args: { p_categoria: string; p_grupo_origem: string }
        Returns: number
      }
      fn_promover_sub_para_categoria: {
        Args: {
          p_categoria_origem: string
          p_grupo_destino: string
          p_grupo_origem: string
          p_sub: string
        }
        Returns: number
      }
      fn_proposta_plano_2027_criar: { Args: { p: Json }; Returns: Json }
      fn_proxima_renovacao_from: {
        Args: { _data_inicio: string }
        Returns: string
      }
      fn_push_texto_seguro: {
        Args: { p_max: number; p_texto: string }
        Returns: string
      }
      fn_reativar_contrato: {
        Args: { _contrato_id: string; _motivo?: string; _nova_data_fim: string }
        Returns: Json
      }
      fn_receitas_sync_automaticas: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      fn_recorrencia_2027_baixa_manual: {
        Args: { p_forma: string; p_id: string }
        Returns: string
      }
      fn_recorrencia_2027_cancelar: {
        Args: { p_proposta_id: string }
        Returns: Json
      }
      fn_recorrencia_2027_cronograma: {
        Args: { p_tentativa_id: string }
        Returns: number
      }
      fn_recorrencia_2027_devidas: {
        Args: { p_hoje: string; p_limite?: number }
        Returns: {
          baixa_manual_forma: string | null
          baixa_manual_por: string | null
          cobranca_id: string | null
          competencia: string
          contrato_id: string | null
          created_at: string
          id: string
          meio: string
          motivo: string | null
          notificacao_inadimplencia_id: string | null
          numero: number
          pago_em: string | null
          pix_cobranca_id: string | null
          pix_recorrencia_id: string | null
          proposta_id: string | null
          proxima_tentativa_em: string | null
          referencia: string | null
          simulado: boolean
          status: string
          tentativas: number
          tid: string | null
          tokenizacao_id: string | null
          updated_at: string
          valor_centavos: number
          vencimento: string
          venda_origem_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "planos_2027_mensalidades"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      fn_recorrencia_2027_devidas_simulacao: {
        Args: { p_hoje: string; p_proposta_id: string }
        Returns: {
          baixa_manual_forma: string | null
          baixa_manual_por: string | null
          cobranca_id: string | null
          competencia: string
          contrato_id: string | null
          created_at: string
          id: string
          meio: string
          motivo: string | null
          notificacao_inadimplencia_id: string | null
          numero: number
          pago_em: string | null
          pix_cobranca_id: string | null
          pix_recorrencia_id: string | null
          proposta_id: string | null
          proxima_tentativa_em: string | null
          referencia: string | null
          simulado: boolean
          status: string
          tentativas: number
          tid: string | null
          tokenizacao_id: string | null
          updated_at: string
          valor_centavos: number
          vencimento: string
          venda_origem_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "planos_2027_mensalidades"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      fn_recorrencia_2027_inadimplente_aviso: {
        Args: { p_id: string }
        Returns: string
      }
      fn_recorrencia_2027_incertas: {
        Args: { p_proposta_id?: string; p_simulado: boolean }
        Returns: {
          baixa_manual_forma: string | null
          baixa_manual_por: string | null
          cobranca_id: string | null
          competencia: string
          contrato_id: string | null
          created_at: string
          id: string
          meio: string
          motivo: string | null
          notificacao_inadimplencia_id: string | null
          numero: number
          pago_em: string | null
          pix_cobranca_id: string | null
          pix_recorrencia_id: string | null
          proposta_id: string | null
          proxima_tentativa_em: string | null
          referencia: string | null
          simulado: boolean
          status: string
          tentativas: number
          tid: string | null
          tokenizacao_id: string | null
          updated_at: string
          valor_centavos: number
          vencimento: string
          venda_origem_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "planos_2027_mensalidades"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      fn_recorrencia_2027_pode_cobrar: {
        Args: { p_id: string }
        Returns: string
      }
      fn_recorrencia_2027_proximo_ciclo: {
        Args: { p_proposta_id: string }
        Returns: string
      }
      fn_recorrencia_2027_reservar: {
        Args: { p_id: string }
        Returns: {
          baixa_manual_forma: string | null
          baixa_manual_por: string | null
          cobranca_id: string | null
          competencia: string
          contrato_id: string | null
          created_at: string
          id: string
          meio: string
          motivo: string | null
          notificacao_inadimplencia_id: string | null
          numero: number
          pago_em: string | null
          pix_cobranca_id: string | null
          pix_recorrencia_id: string | null
          proposta_id: string | null
          proxima_tentativa_em: string | null
          referencia: string | null
          simulado: boolean
          status: string
          tentativas: number
          tid: string | null
          tokenizacao_id: string | null
          updated_at: string
          valor_centavos: number
          vencimento: string
          venda_origem_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "planos_2027_mensalidades"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_recorrencia_2027_resultado: {
        Args: {
          p_hoje: string
          p_id: string
          p_motivo: string
          p_resultado: string
          p_tid: string
        }
        Returns: string
      }
      fn_recorrencia_2027_resultado_rede: {
        Args: {
          p_autorizacao: string
          p_hoje: string
          p_id: string
          p_motivo: string
          p_nsu: string
          p_resultado: string
          p_return_code: string
          p_return_message: string
          p_tid: string
        }
        Returns: string
      }
      fn_recorrencia_2027_teste_real_reservar: {
        Args: { p_proposta_id: string }
        Returns: Json
      }
      fn_recovery_mensal: {
        Args: { p_carga_inicial?: boolean; p_data?: string }
        Returns: Json
      }
      fn_recovery_mensal_meu: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      fn_recovery_mensal_tipo_elegivel: {
        Args: { p_tipo: string }
        Returns: boolean
      }
      fn_registrar_motivo_edicao_cobranca: {
        Args: { p_cobranca_ids: string[]; p_motivo: string }
        Returns: undefined
      }
      fn_renomear_nivel_exercicio: {
        Args: {
          p_categoria: string
          p_grupo: string
          p_novo_nome: string
          p_subcategoria: string
        }
        Returns: undefined
      }
      fn_renovar_start_2027: {
        Args: { p_data?: string; p_plano: string }
        Returns: Json
      }
      fn_resolver_prof_avaliacao: {
        Args: { _aluno_id: string; _avaliador: string; _data: string }
        Returns: string
      }
      fn_resolver_responsavel_reavaliacao: {
        Args: { _aluno_id: string; _fallback: string }
        Returns: string
      }
      fn_responder_sugestao: {
        Args: { p_resposta?: string; p_status: string; p_sugestao_id: string }
        Returns: {
          aluno_id: string
          categoria: string
          created_at: string
          descricao: string
          id: string
          respondido_em: string | null
          respondido_por: string | null
          resposta: string | null
          status: string
          titulo: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "portal_sugestoes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fn_reveal_annex_cpf: { Args: { p_annex_id: string }; Returns: string }
      fn_reveal_cpf: { Args: { p_aluno_id: string }; Returns: string }
      fn_reveal_cpf_service: { Args: { p_aluno_id: string }; Returns: string }
      fn_reveal_inscricao_cpf: {
        Args: { p_inscricao_id: string }
        Returns: string
      }
      fn_reveal_profile_cpf: { Args: { p_user_id: string }; Returns: string }
      fn_saldo_creditos_treino_aluno: {
        Args: { p_aluno_id: string }
        Returns: Json
      }
      fn_sanitize_rede_response: { Args: { p_raw: Json }; Returns: Json }
      fn_semestral_ativar_venda: {
        Args: { p_contrato: string; p_venda: string }
        Returns: undefined
      }
      fn_semestral_cancelar: {
        Args: { p_contrato: string; p_motivo?: string }
        Returns: Json
      }
      fn_semestral_definir_cartao: {
        Args: { p_cartao: string; p_venda: string }
        Returns: Json
      }
      fn_semestral_definir_cartao_core: {
        Args: { p_cartao: string; p_venda: string }
        Returns: Json
      }
      fn_semestral_desistir: {
        Args: { p_motivo?: string; p_venda: string }
        Returns: Json
      }
      fn_semestral_diario: { Args: { p_data?: string }; Returns: Json }
      fn_semestral_elegivel: {
        Args: {
          p_aluno: string
          p_codigo: string
          p_hoje?: string
          p_ignorar_cpf?: boolean
        }
        Returns: Json
      }
      fn_semestral_encerrar_sem_pagamento: {
        Args: {
          p_acao: string
          p_motivo: string
          p_por: string
          p_venda: string
        }
        Returns: Json
      }
      fn_semestral_expirar: { Args: { p_data: string }; Returns: Json }
      fn_semestral_gerar_mensalidade: {
        Args: { p_n: number; p_token: string; p_venda: string }
        Returns: string
      }
      fn_semestral_itens_elegiveis: {
        Args: { p_aluno: string; p_hoje?: string }
        Returns: {
          agregadora_requerida: string | null
          atividade: string
          ativo: boolean
          avaliacoes_funcionais_meses: number[] | null
          bota_compressao_mes: number
          brindes: Json | null
          codigo: string | null
          cor: string | null
          created_at: string
          familia: string | null
          fidelidade_meses: number
          frequencia: Database["public"]["Enums"]["plano_frequencia"]
          id: string
          ilimitado: boolean
          liberacao_creditos: string | null
          licenca_dias: number | null
          modalidade_cobranca: string | null
          nivel_clube: string | null
          nome: string
          nome_exibicao: string | null
          periodo_meses: number
          permite_fixar_horario: boolean
          plano_base_requerido: string | null
          preco_fixo_ciclos: number | null
          quantidade_creditos: number | null
          reposicao_saldo_pct: number
          taxa_recorrencia: number
          updated_at: string
          valor: number
          vendavel_ate: string | null
          vendavel_desde: string | null
          versao: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "planos_catalogo"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      fn_semestral_link_criar: { Args: { p_venda: string }; Returns: Json }
      fn_semestral_link_validade: {
        Args: { p_agora: string; p_venda_criada: string }
        Returns: string
      }
      fn_semestral_teste_real: {
        Args: { p_aluno: string; p_codigo: string }
        Returns: number
      }
      fn_semestral_valor_ciclo: {
        Args: { p_contrato: string; p_n: number }
        Returns: number
      }
      fn_semestral_venda_paga: { Args: { p_venda: string }; Returns: boolean }
      fn_service_set_cpf: {
        Args: { p_aluno_id: string; p_cpf: string }
        Returns: undefined
      }
      fn_servico_categoria_rescisao: {
        Args: { p_tipo_servico: string }
        Returns: string
      }
      fn_site_foto_publicada: { Args: { p_nome: string }; Returns: boolean }
      fn_site_fotos_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fn_site_fotos_publico: {
        Args: Record<PropertyKey, never>
        Returns: {
          arquivo_height: number
          arquivo_path: string
          arquivo_width: number
          chave: string
          desk_x: number
          desk_y: number
          desk_zoom: number
          mob_x: number
          mob_y: number
          mob_zoom: number
        }[]
      }
      fn_staff_excluir_horario_treino: {
        Args: {
          p_data: string
          p_escopo: string
          p_previa?: boolean
          p_slot_id: string
        }
        Returns: Json
      }
      fn_staff_excluir_treino_agendamento: {
        Args: { p_agendamento_id: string; p_estornar?: boolean }
        Returns: Json
      }
      fn_suporte_registrar_pergunta: {
        Args: {
          p_conteudo: string
          p_conversa: string
          p_limite: number
          p_usuario: string
        }
        Returns: Json
      }
      fn_tarefa_tecnica: { Args: { _tipo: string }; Returns: boolean }
      fn_tem_plano_corrida: {
        Args: { p_aluno_id: string; p_data?: string }
        Returns: boolean
      }
      fn_tentar_comissao_agregadora: {
        Args: { _aluno: string; _data_treino?: string }
        Returns: string
      }
      fn_tentar_comissao_experimental: {
        Args: { _agenda: string; _aluno: string; _profissional: string }
        Returns: undefined
      }
      fn_treino_concluir_sessao: {
        Args: {
          p_agendamento_id?: string
          p_aluno_id: string
          p_foi_troca?: boolean
          p_observacoes?: string
          p_treino_id: string
          p_variacao: string
          p_variacao_original?: string
        }
        Returns: Json
      }
      fn_treino_slot_vale_em: {
        Args: { p_data: string; p_slot_id: string }
        Returns: boolean
      }
      fn_treino_variacao_atual: {
        Args: { p_aluno_id: string; p_treino_id: string }
        Returns: Json
      }
      fn_update_cpf: {
        Args: { p_aluno_id: string; p_novo_cpf: string }
        Returns: undefined
      }
      fn_update_profile_cpf: {
        Args: { p_novo_cpf: string; p_user_id: string }
        Returns: undefined
      }
      fn_user_can_see_notificacao: {
        Args: { _notif_id: string; _user_id: string }
        Returns: boolean
      }
      fn_user_created_notificacao: {
        Args: { _notif_id: string; _user_id: string }
        Returns: boolean
      }
      fn_validar_link_cartao: { Args: { p_token: string }; Returns: Json }
      fn_validar_link_contrato: { Args: { p_token: string }; Returns: Json }
      fn_venda_2027_criar: { Args: { p: Json }; Returns: Json }
      fn_venda_2027_criar_retroativa: { Args: { p: Json }; Returns: Json }
      fn_venda_2027_gravar: {
        Args: {
          p: Json
          p_canal: string
          p_origem: string
          p_sem_cobrancas: boolean
          p_teste: boolean
          p_uid: string
        }
        Returns: Json
      }
      fn_venda_balcao_recorrente: {
        Args: { p_catalogo: string; p_origem: string }
        Returns: boolean
      }
      fn_venda_plano_fortem: { Args: { p_venda_id: string }; Returns: boolean }
      fn_venda_semestral_criar: { Args: { p: Json }; Returns: Json }
      fn_venda_servicos_2027_criar: { Args: { p: Json }; Returns: Json }
      get_dashboard_data: { Args: { _professor_id?: string }; Returns: Json }
      get_webhook_secret: { Args: Record<PropertyKey, never>; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id?: string }; Returns: boolean }
      is_admin_role: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_coordenador_ou_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_coordinator_or_admin: { Args: { _user_id?: string }; Returns: boolean }
      is_professor_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_staff:
        | { Args: Record<PropertyKey, never>; Returns: boolean }
        | { Args: { _user_id: string }; Returns: boolean }
      is_staff_or_aluno: { Args: Record<PropertyKey, never>; Returns: boolean }
      search_cadastros: {
        Args: { termo: string }
        Returns: {
          current_pipeline_stage_id: string
          id: string
          nome: string
          status: string
          telefone: string
        }[]
      }
      unaccent: { Args: { "": string }; Returns: string }
    }
    Enums: {
      adquirente_modalidade:
        | "debito"
        | "credito_vista"
        | "credito_2_6x"
        | "credito_7_12x"
      app_role:
        | "admin"
        | "coordenador"
        | "professor"
        | "nutricionista"
        | "fisioterapeuta"
        | "aluno"
      beneficio_periodicidade: "dia" | "semana" | "mes" | "livre"
      beneficio_tipo:
        | "desconto_percentual"
        | "desconto_valor"
        | "gratuidade"
        | "vantagem_exclusiva"
        | "cashback_futuro"
      clube_alerta_severidade: "info" | "aviso" | "critico"
      clube_alerta_tipo:
        | "cron_falha"
        | "divergencia_nivel"
        | "sincronizacao_parcial"
        | "manual"
      clube_nivel_membro: "bronze" | "prata" | "ouro" | "diamante" | "platina"
      clube_status_membro: "ativo" | "bloqueado" | "inadimplente" | "cancelado"
      comissao_pendencia_tipo:
        | "avaliar_experimental"
        | "concluir_avaliacao_funcional"
        | "upload_arquivo_forca"
        | "aguardando_pagamento_plano"
      comissao_status:
        | "pendente"
        | "em_validacao"
        | "aprovado"
        | "pago"
        | "cancelado"
      comissao_tipo:
        | "treino_experimental"
        | "avaliacao_funcional"
        | "carteira_ativa"
      credito_movimento_tipo: "compra" | "consumo" | "estorno" | "ajuste"
      notif_acao:
        | "criada"
        | "editada"
        | "visualizada"
        | "respondida"
        | "status_alterado"
        | "arquivada"
        | "comentario"
        | "anexo"
      notif_categoria:
        | "pauta_tecnica"
        | "reuniao"
        | "manutencao"
        | "administrativo"
        | "aluno"
        | "financeiro"
        | "comercial"
        | "marketing"
        | "estrutura"
        | "equipamentos"
        | "emergencial"
        | "outro"
        | "ponto"
      notif_dest_status:
        | "nao_visualizada"
        | "visualizada"
        | "em_andamento"
        | "respondida"
        | "concluida"
        | "arquivada"
      notif_prioridade: "baixa" | "media" | "alta" | "urgente"
      notif_status:
        | "nao_visualizada"
        | "visualizada"
        | "em_andamento"
        | "respondida"
        | "concluida"
        | "arquivada"
      notif_tipo: "simples" | "solicitacao" | "reuniao" | "manutencao"
      parceiro_modo_validacao: "qr_scan" | "cpf_manual" | "lista_nome"
      pipeline_funnel: "prospects" | "aluno" | "inativo"
      pipeline_movement_source:
        | "manual"
        | "auto_avaliacao"
        | "auto_plano"
        | "auto_agenda"
        | "auto_evasao"
        | "auto_recuperacao"
      plano_frequencia: "1x" | "2x" | "3x" | "livre"
      ponto_atv_forma_pgto: "pagamento" | "banco_horas"
      ponto_banco_tipo:
        | "credito_manual"
        | "debito_manual"
        | "compensacao"
        | "ajuste_saldo"
        | "tolerancia_excedida"
        | "hora_extra"
        | "vencimento"
        | "rescisao"
        | "substituicao"
        | "atividade_especial"
      ponto_evento_tipo:
        | "entrada"
        | "intervalo_inicio"
        | "intervalo_fim"
        | "saida"
      ponto_fechamento_status: "aberto" | "em_revisao" | "aprovado"
      ponto_feriado_tipo:
        | "nacional"
        | "estadual"
        | "municipal"
        | "facultativo"
        | "recesso"
      ponto_ferias_tipo: "ferias" | "folga" | "atestado" | "licenca"
      ponto_jornada_status:
        | "em_andamento"
        | "em_intervalo"
        | "encerrada"
        | "bloqueada"
      ponto_origem: "web" | "mobile" | "ajuste_manual"
      ponto_status_dia:
        | "dentro_tolerancia"
        | "divergencia_leve"
        | "divergencia_considerada"
        | "banco_negativo"
        | "hora_extra"
        | "jornada_incompleta"
        | "falta_marcacao"
        | "em_analise"
      ponto_subs_forma_pgto: "pagamento" | "banco_horas"
      ponto_subs_status: "pendente" | "aprovada" | "rejeitada"
      regra_elegibilidade_tipo:
        | "plano"
        | "frequencia_minima"
        | "status_financeiro"
        | "tempo_matricula"
      tipo_acordo_intervalo: "estendido_2h" | "reduzido_30min"
      tipo_vinculo_trabalhista:
        | "horista"
        | "mensalista"
        | "pj"
        | "estagiario"
        | "autonomo"
        | "coordenador_gestao"
      uso_origem_validacao: "scanner" | "cpf_manual" | "admin"
      uso_status_validacao: "valido" | "recusado" | "expirado" | "bloqueado"
      venda_status: "pendente" | "pago" | "cancelado" | "falha" | "estornado"
      venda_tipo: "plano" | "servico"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      adquirente_modalidade: [
        "debito",
        "credito_vista",
        "credito_2_6x",
        "credito_7_12x",
      ],
      app_role: [
        "admin",
        "coordenador",
        "professor",
        "nutricionista",
        "fisioterapeuta",
        "aluno",
      ],
      beneficio_periodicidade: ["dia", "semana", "mes", "livre"],
      beneficio_tipo: [
        "desconto_percentual",
        "desconto_valor",
        "gratuidade",
        "vantagem_exclusiva",
        "cashback_futuro",
      ],
      clube_alerta_severidade: ["info", "aviso", "critico"],
      clube_alerta_tipo: [
        "cron_falha",
        "divergencia_nivel",
        "sincronizacao_parcial",
        "manual",
      ],
      clube_nivel_membro: ["bronze", "prata", "ouro", "diamante", "platina"],
      clube_status_membro: ["ativo", "bloqueado", "inadimplente", "cancelado"],
      comissao_pendencia_tipo: [
        "avaliar_experimental",
        "concluir_avaliacao_funcional",
        "upload_arquivo_forca",
        "aguardando_pagamento_plano",
      ],
      comissao_status: [
        "pendente",
        "em_validacao",
        "aprovado",
        "pago",
        "cancelado",
      ],
      comissao_tipo: [
        "treino_experimental",
        "avaliacao_funcional",
        "carteira_ativa",
      ],
      credito_movimento_tipo: ["compra", "consumo", "estorno", "ajuste"],
      notif_acao: [
        "criada",
        "editada",
        "visualizada",
        "respondida",
        "status_alterado",
        "arquivada",
        "comentario",
        "anexo",
      ],
      notif_categoria: [
        "pauta_tecnica",
        "reuniao",
        "manutencao",
        "administrativo",
        "aluno",
        "financeiro",
        "comercial",
        "marketing",
        "estrutura",
        "equipamentos",
        "emergencial",
        "outro",
        "ponto",
      ],
      notif_dest_status: [
        "nao_visualizada",
        "visualizada",
        "em_andamento",
        "respondida",
        "concluida",
        "arquivada",
      ],
      notif_prioridade: ["baixa", "media", "alta", "urgente"],
      notif_status: [
        "nao_visualizada",
        "visualizada",
        "em_andamento",
        "respondida",
        "concluida",
        "arquivada",
      ],
      notif_tipo: ["simples", "solicitacao", "reuniao", "manutencao"],
      parceiro_modo_validacao: ["qr_scan", "cpf_manual", "lista_nome"],
      pipeline_funnel: ["prospects", "aluno", "inativo"],
      pipeline_movement_source: [
        "manual",
        "auto_avaliacao",
        "auto_plano",
        "auto_agenda",
        "auto_evasao",
        "auto_recuperacao",
      ],
      plano_frequencia: ["1x", "2x", "3x", "livre"],
      ponto_atv_forma_pgto: ["pagamento", "banco_horas"],
      ponto_banco_tipo: [
        "credito_manual",
        "debito_manual",
        "compensacao",
        "ajuste_saldo",
        "tolerancia_excedida",
        "hora_extra",
        "vencimento",
        "rescisao",
        "substituicao",
        "atividade_especial",
      ],
      ponto_evento_tipo: [
        "entrada",
        "intervalo_inicio",
        "intervalo_fim",
        "saida",
      ],
      ponto_fechamento_status: ["aberto", "em_revisao", "aprovado"],
      ponto_feriado_tipo: [
        "nacional",
        "estadual",
        "municipal",
        "facultativo",
        "recesso",
      ],
      ponto_ferias_tipo: ["ferias", "folga", "atestado", "licenca"],
      ponto_jornada_status: [
        "em_andamento",
        "em_intervalo",
        "encerrada",
        "bloqueada",
      ],
      ponto_origem: ["web", "mobile", "ajuste_manual"],
      ponto_status_dia: [
        "dentro_tolerancia",
        "divergencia_leve",
        "divergencia_considerada",
        "banco_negativo",
        "hora_extra",
        "jornada_incompleta",
        "falta_marcacao",
        "em_analise",
      ],
      ponto_subs_forma_pgto: ["pagamento", "banco_horas"],
      ponto_subs_status: ["pendente", "aprovada", "rejeitada"],
      regra_elegibilidade_tipo: [
        "plano",
        "frequencia_minima",
        "status_financeiro",
        "tempo_matricula",
      ],
      tipo_acordo_intervalo: ["estendido_2h", "reduzido_30min"],
      tipo_vinculo_trabalhista: [
        "horista",
        "mensalista",
        "pj",
        "estagiario",
        "autonomo",
        "coordenador_gestao",
      ],
      uso_origem_validacao: ["scanner", "cpf_manual", "admin"],
      uso_status_validacao: ["valido", "recusado", "expirado", "bloqueado"],
      venda_status: ["pendente", "pago", "cancelado", "falha", "estornado"],
      venda_tipo: ["plano", "servico"],
    },
  },
} as const
