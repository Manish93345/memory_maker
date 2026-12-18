# 15 --- Risk Register

  --------------------------------------------------------------------------------------------
  ID             Risk                  Impact               Mitigation          Priority
  -------------- --------------------- -------------------- ------------------- --------------
  R1             Free plan disallows   Suspension/terms     Verify exact plan   Critical
                 commercial use        breach               before real data    

  R2             Free quota/sleep      Customer cannot      Capacity check,     High
                                       access               pilot limits,       
                                                            fallback            

  R3             Local/ephemeral       Images disappear     Durable object      Critical
                 thumbnails                                 storage and restore 
                                                            test                

  R4             Originals in one      Irreplaceable loss   Independent backup, Critical
                 location                                   manifest/checksum   

  R5             Session IDOR/link     Privacy breach       High-entropy token, Critical
                 leak                                       hashing, rate       
                                                            limit, scope checks 

  R6             Code brute force      Unauthorised access  Rate limit,         High
                                                            backoff, audit      

  R7             Limit only in         Limit bypass         Transactional       High
                 frontend                                   server-side         
                                                            enforcement         

  R8             Export retry          Wrong deliverables   Idempotency and     High
                 duplicates                                 checksum            

  R9             Spoofed               Incorrect financial  Signature           Critical
                 payment/webhook       state                verification and    
                 replay                                     event dedupe        

  R10            Incorrect tax/invoice Compliance risk      CA review and       High
                                                            configurable rules  

  R11            Scope creep           Delayed launch       P0/P1/P2 discipline High

  R12            Quotation site        Business disruption  Separate release,   High
                 regression                                 smoke check,        
                                                            rollback            

  R13            Secret committed      Account compromise   Ignore rules,       Critical
                                                            scanning, rotate    

  R14            Unclear               Privacy/reputation   Explicit policy and High
                 retention/marketing                        separate opt-in     
                 consent                                                        

  R15            Owner account         Operations blocked   Secure recovery and Medium
                 unavailable                                secondary           
                                                            authorised admin    

  R16            Server neglected      Downtime/security    Maintenance owner,  High
                                       exposure             monitoring and      
                                                            backup drills       
  --------------------------------------------------------------------------------------------

Review critical/high risks before public release and after hosting,
payment, storage or authentication changes.
